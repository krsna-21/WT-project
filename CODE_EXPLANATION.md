# Eventify Application - Code Explanation Guide

## Project Overview
Eventify is a **client-side event management application** built with HTML, CSS, and JavaScript. It allows users to register, log in, create events, view events, and manage their profile. All data is stored locally in the browser.

---

## 1. AUTH.JS - Authentication System

### What it does:
Handles user registration, login, logout, and user authentication.

### Key Functions:

#### **simpleHash(s)**
```javascript
function simpleHash(s) {
  return btoa(s).split('').reverse().join('');
}
```
- Encodes password into a simple hash
- `btoa()` = base64 encoding
- `.split('').reverse().join('')` = reverses the string
- ⚠️ **NOT secure** - only for demo purposes
- Real apps use bcrypt or Argon2

#### **loadUsers()**
```javascript
function loadUsers() {
  const raw = localStorage.getItem(AUTH_USERS_KEY);
  return raw ? JSON.parse(raw) : {};
}
```
- Reads all users from localStorage
- `localStorage.getItem()` = fetch from browser storage
- `JSON.parse()` = converts string back to object
- Returns empty object `{}` if no users exist

#### **saveUsers(users)**
```javascript
function saveUsers(users) {
  localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
}
```
- Saves all users to localStorage
- `JSON.stringify()` = converts object to string
- Key used: `users_db_v1`

#### **registerUser({ username, email, password, isAdmin })**
```javascript
function registerUser({ username, email, password, isAdmin = false }) {
  username = (username || '').trim().toLowerCase();  // clean input
  email = (email || '').trim();
  
  // Validate: all fields must be filled
  if (!username || !email || !password) {
    return { ok: false, error: 'Missing fields' };
  }
  
  const users = loadUsers();
  
  // Check: username already taken?
  if (users[username]) return { ok: false, error: 'Username taken' };
  
  // Check: email already used?
  for (const k in users) {
    if (users[k].email === email) 
      return { ok: false, error: 'Email already used' };
  }
  
  // Create new user
  users[username] = {
    username,
    email,
    pass: simpleHash(password),      // hash the password
    isAdmin: !!isAdmin,               // convert to boolean
    joinedDate: new Date().toISOString()  // store signup date
  };
  
  saveUsers(users);
  localStorage.setItem(AUTH_CURR_KEY, username);  // auto-login
  return { ok: true };
}
```
**Flow:**
1. Clean username (trim, lowercase)
2. Validate all fields are filled
3. Load existing users
4. Check if username is taken
5. Check if email is taken
6. Create new user object with hashed password
7. Save to localStorage
8. Auto-login the new user
9. Return success

#### **loginUser({ username, password })**
```javascript
function loginUser({ username, password }) {
  username = username.trim().toLowerCase();
  const users = loadUsers();
  const u = users[username];
  
  // User doesn't exist
  if (!u) return { ok: false, error: 'Invalid username or password' };
  
  // Password doesn't match
  if (u.pass !== simpleHash(password)) 
    return { ok: false, error: 'Invalid username or password' };
  
  localStorage.setItem(AUTH_CURR_KEY, username);
  if (typeof updateAddButtonVisibility === 'function') 
    updateAddButtonVisibility();
  return { ok: true };
}
```
**Flow:**
1. Find user by username
2. Check if user exists
3. Check if password hash matches
4. Store username in current session
5. Update button visibility
6. Return success

#### **getCurrentUser()**
```javascript
function getCurrentUser() {
  const uname = localStorage.getItem(AUTH_CURR_KEY);
  if (!uname) return null;  // not logged in
  
  const users = loadUsers();
  if (!users[uname]) return null;  // user deleted
  
  return {
    username: users[uname].username,
    email: users[uname].email,
    isAdmin: !!users[uname].isAdmin
  };
}
```
**Returns:** Current logged-in user or `null` if not logged in

#### **logoutUser()**
```javascript
function logoutUser() {
  localStorage.removeItem(AUTH_CURR_KEY);
  if (typeof updateAddButtonVisibility === 'function') 
    updateAddButtonVisibility();
}
```
**Does:** Removes current user from session

#### **isCurrentUserAdmin()**
```javascript
function isCurrentUserAdmin() {
  const u = getCurrentUser();
  return u && u.isAdmin;
}
```
**Returns:** `true` if user is admin, else `false`

#### **isCurrentUserLoggedIn()**
```javascript
function isCurrentUserLoggedIn() {
  return getCurrentUser() !== null;
}
```
**Returns:** `true` if user is logged in, else `false`

---

## 2. SCRIPTS.JS - Event Management

### What it does:
Handles event creation, reading, updating, deleting, searching, and filtering.

### Key Concepts:

#### **Unique ID Generation**
```javascript
const uid = () => 'ev_' + Date.now() + '_' + Math.floor(Math.random()*1000);
```
- Creates unique event IDs
- Format: `ev_1731401234567_123`
- `Date.now()` = current timestamp in milliseconds
- Random number added to ensure uniqueness

#### **Date Helper Functions**
```javascript
function offsetDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0,10);  // returns YYYY-MM-DD
}
```
- Creates date string X days in the future
- Used for sample events: `offsetDate(5)` = 5 days from now

#### **loadEvents()**
```javascript
function loadEvents() {
  updateAddButtonVisibility();
  const raw = localStorage.getItem(STORAGE_KEY);
  
  if (raw) {
    // Load existing events
    try {
      events = JSON.parse(raw);
    } catch (e) { events = []; }
  } else {
    // First time: create sample events
    events = [
      {
        id: uid(),
        name: "Annual Tech Conference 2025",
        email: "organizer@techconf.example",
        date: offsetDate(5),
        time: "09:00",
        capacity: 500,
        venue: "Grand Convention Center",
        desc: "Join us for the biggest tech conference..."
      },
      // ... more events
    ];
    saveEvents();
  }
}
```
**Flow:**
1. Update button visibility based on login status
2. Try to load events from storage
3. If no events exist, seed with sample data
4. Save to storage

#### **saveEvents()**
```javascript
function saveEvents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  updateStorageInfo();  // show storage usage
}
```
**Does:** Saves entire events array to localStorage

#### **renderEvents()**
```javascript
function renderEvents() {
  // Get search/filter/sort values
  const q = searchInput.value.trim().toLowerCase();
  const dateFilter = filterDate.value;
  const sort = sortBy.value;

  // Filter events
  let list = events.filter(ev => {
    // Search in name, venue, description, email
    if (q) {
      const hay = (ev.name + ' ' + ev.venue + ' ' + ev.desc + ' ' + ev.email).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    
    // Filter by date
    if (dateFilter === 'upcoming') 
      return new Date(ev.date) >= startOfDay(new Date());
    if (dateFilter === 'past') 
      return new Date(ev.date) < startOfDay(new Date());
    
    return true;
  });

  // Sort events
  if (sort === 'dateAsc') 
    list.sort((a,b) => new Date(a.date+'T'+a.time) - new Date(b.date+'T'+b.time));
  if (sort === 'dateDesc') 
    list.sort((a,b) => new Date(b.date+'T'+b.time) - new Date(a.date+'T'+a.time));
  if (sort === 'nameAsc') 
    list.sort((a,b) => a.name.localeCompare(b.name));

  // Clear table
  eventsTbody.innerHTML = '';
  
  // Show message if no events
  if (list.length === 0) {
    noEvents.style.display = '';
    noEvents.innerHTML = isCurrentUserLoggedIn() ? 
      'No events found. Click <strong>+ Add Event</strong> to create one.' :
      'No events found. Login to create events.';
    return;
  }
  
  noEvents.style.display = 'none';

  // Build table rows
  for (const ev of list) {
    const tr = document.createElement('tr');
    const dateTime = `${formatDate(ev.date)} ${ev.time}`;
    
    tr.innerHTML = `
      <td><strong>${escapeHtml(ev.name)}</strong>...</td>
      <td>${dateTime}</td>
      <td>${escapeHtml(ev.venue)}</td>
      <td>${ev.capacity}</td>
      <td>${escapeHtml(ev.email)}</td>
      <td class="text-end">
        <div class="btn-group">
          <button class="btn btn-sm btn-outline-primary" data-action="edit" data-id="${ev.id}" ${!isCurrentUserLoggedIn() ? 'disabled' : ''}>Edit</button>
          <button class="btn btn-sm btn-outline-secondary" data-action="duplicate" data-id="${ev.id}" ${!isCurrentUserLoggedIn() ? 'disabled' : ''}>Duplicate</button>
          <button class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${ev.id}" ${!isCurrentUserLoggedIn() ? 'disabled' : ''}>Delete</button>
        </div>
        ${!isCurrentUserLoggedIn() ? '<div class="text-muted small mt-1">Login to manage events</div>' : ''}
      </td>
    `;
    eventsTbody.appendChild(tr);
  }
}
```

**Key Points:**
- **Search:** Converts to lowercase and checks if query string is in event data
- **Filter:** Checks if date is >= today (upcoming) or < today (past)
- **Sort:** Uses JavaScript `.sort()` with comparison functions
- **Security:** Buttons disabled for guests, only visible for logged-in users

#### **Event CRUD Operations**

**Create/Edit:**
```javascript
function openAddModal() {
  modalTitle.textContent = 'Add Event';
  deleteBtn.style.display = 'none';
  eventForm.reset();
  fields.id.value = '';
  fields.date.value = new Date().toISOString().slice(0,10);
  eventModal.show();
}

function openEditModal(id) {
  const ev = events.find(x => x.id === id);
  if (!ev) return;
  
  modalTitle.textContent = 'Edit Event';
  deleteBtn.style.display = '';
  // Fill form with event data
  fields.id.value = ev.id;
  fields.name.value = ev.name;
  // ... other fields
  eventModal.show();
}
```

**Duplicate:**
```javascript
function duplicateEvent(id) {
  const ev = events.find(x => x.id === id);
  if (!ev) return;
  
  const copy = {...ev, id: uid(), name: ev.name + ' (Copy)'};
  events.push(copy);
  saveEvents();
  renderEvents();
}
```

**Delete:**
```javascript
function removeEvent(id) {
  if (!confirm('Delete this event?')) return;
  
  events = events.filter(x => x.id !== id);
  saveEvents();
  renderEvents();
}
```

#### **Form Submission**
```javascript
eventForm.addEventListener('submit', (e) => {
  e.preventDefault();
  
  // Check authentication
  if (!isCurrentUserLoggedIn()) {
    alert('Please log in to manage events.');
    return;
  }
  
  // Validate
  clearFormValidation();
  const data = {
    id: fields.id.value || uid(),
    name: fields.name.value.trim(),
    email: fields.email.value.trim(),
    date: fields.date.value,
    time: fields.time.value,
    capacity: Number(fields.capacity.value),
    venue: fields.venue.value.trim(),
    desc: fields.desc.value.trim(),
  };

  // Check for errors
  const errors = validateEvent(data);
  if (Object.keys(errors).length > 0) {
    // Show error messages
    for (const k of Object.keys(errors)) {
      const el = fields[k];
      if (el) el.classList.add('is-invalid');
    }
    return;
  }

  // Save or update
  const existingIndex = events.findIndex(x => x.id === data.id);
  if (existingIndex >= 0) {
    events[existingIndex] = data;  // Update
  } else {
    events.push(data);  // Create
  }
  
  saveEvents();
  eventModal.hide();
  renderEvents();
});
```

---

## 3. THEME-TOGGLE.JS - Dark Mode

### What it does:
Manages light/dark theme switching with localStorage persistence.

### Key Functions:

#### **savedPreference()**
```javascript
function savedPreference() {
  const v = localStorage.getItem(KEY);
  return v === 'dark' ? 'dark' : v === 'light' ? 'light' : null;
}
```
- Checks if user previously saved a theme choice
- Returns `'dark'`, `'light'`, or `null`

#### **systemPrefersDark()**
```javascript
function systemPrefersDark() {
  return window.matchMedia && 
         window.matchMedia('(prefers-color-scheme: dark)').matches;
}
```
- Checks OS/browser dark mode preference
- Uses CSS media query `prefers-color-scheme`

#### **applyTheme(theme)**
```javascript
function applyTheme(theme) {
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
    if (iconEl) iconEl.textContent = '☀️';
  } else {
    document.documentElement.classList.remove('dark');
    if (iconEl) iconEl.textContent = '🌙';
  }
}
```
- Adds/removes `dark` class to `<html>` element
- CSS rules use `html.dark` to style dark mode
- Changes icon emoji

#### **Theme Selection Priority**
```
1. User's saved preference (highest)
2. System preference (middle)
3. Light mode (default)
```

#### **Toggle Button**
```javascript
toggleBtn.addEventListener('click', () => {
  const nowIsDark = document.documentElement.classList.contains('dark');
  const next = nowIsDark ? 'light' : 'dark';
  localStorage.setItem(KEY, next);  // Save choice
  applyTheme(next);
});
```

---

## 4. PROFILE.JS - User Profile Management

### What it does:
Allows users to view and edit their profile, change password, and delete account.

### Key Functions:

#### **loadProfileDisplay(user)**
- Displays current user information
- Shows join date, admin status, email, username

#### **Edit Profile**
```javascript
editProfileForm.addEventListener('submit', (e) => {
  e.preventDefault();
  
  const user = getCurrentUser();
  const users = loadUsers();
  const userEmail = editEmail.value.trim();

  // Check if email already used
  for (const username in users) {
    if (username !== user.username && users[username].email === userEmail) {
      alert('This email is already in use');
      return;
    }
  }

  // Update email
  users[user.username].email = userEmail;
  saveUsers(users);
  
  // Refresh display
  loadProfileDisplay(getCurrentUser());
  alert('Profile updated successfully!');
});
```

#### **Change Password**
```javascript
changePasswordForm.addEventListener('submit', (e) => {
  e.preventDefault();
  
  const user = getCurrentUser();
  const users = loadUsers();
  const userRecord = users[user.username];

  // Verify current password
  if (userRecord.pass !== simpleHash(currentPassword.value)) {
    alert('Current password is incorrect');
    return;
  }

  // Update password
  userRecord.pass = simpleHash(newPassword.value);
  saveUsers(users);
  alert('Password changed successfully!');
});
```

#### **Delete Account**
```javascript
deleteAccountBtn.addEventListener('click', () => {
  if (!confirm('Delete account?')) return;
  
  const user = getCurrentUser();
  const users = loadUsers();
  delete users[user.username];
  saveUsers(users);
  
  logoutUser();
  window.location.href = 'index.html';
});
```

---

## 5. Application Flow

### User Registration:
```
register.html form
    ↓
registerUser() in auth.js
    ↓
Validate inputs
    ↓
Check username/email unique
    ↓
Hash password
    ↓
Save to localStorage (users_db_v1)
    ↓
Auto-login user
    ↓
Redirect to dashboard
```

### User Login:
```
login.html form
    ↓
loginUser() in auth.js
    ↓
Find user in localStorage
    ↓
Verify password hash
    ↓
Save to auth session (auth_current_v1)
    ↓
Update UI
    ↓
Redirect to dashboard
```

### View Events:
```
loadEvents() from localStorage (events_data_v1)
    ↓
renderEvents() with search/filter/sort
    ↓
Display in HTML table
    ↓
Disable buttons for guests
```

### Create Event:
```
Modal form submission
    ↓
Validate data
    ↓
Generate unique ID
    ↓
Add to events array
    ↓
saveEvents() to localStorage
    ↓
renderEvents() to update display
```

---

## 6. Security Considerations

### Current Limitations:
- ❌ Passwords stored with weak hashing (demo only)
- ❌ No server-side authentication
- ❌ Data visible in browser DevTools
- ❌ No encryption
- ❌ localStorage can be cleared by user

### For Production:
- ✅ Use real database (MySQL, MongoDB, etc.)
- ✅ Use bcrypt/Argon2 for password hashing
- ✅ Implement server-side authentication
- ✅ Use HTTPS/TLS encryption
- ✅ Validate on both client AND server
- ✅ Use secure session tokens

---

## 7. Key JavaScript Concepts Used

| Concept | Example | Purpose |
|---------|---------|---------|
| **Arrow Functions** | `const uid = () => 'ev_' + ...` | Short function syntax |
| **Template Literals** | `` `${variable}` `` | String interpolation |
| **Destructuring** | `{ username, email }` | Extract object properties |
| **Spread Operator** | `{...ev, id: uid()}` | Copy object with changes |
| **Array Methods** | `.filter()`, `.map()`, `.find()` | Array operations |
| **localStorage** | `localStorage.getItem/setItem` | Browser storage |
| **JSON** | `JSON.parse/stringify` | Object ↔ String conversion |
| **Event Listeners** | `.addEventListener('click', ...)` | Handle user actions |
| **DOM Manipulation** | `.getElementById()`, `.innerHTML` | Update HTML |
| **Date Object** | `new Date()`, `.toISOString()` | Date handling |

---

## 8. File Structure

```
project/
├── index.html              ← Main events page
├── login.html              ← Login form
├── register.html           ← Registration form
├── profile.html            ← User profile page
├── admin.html              ← Admin dashboard
├── about.html              ← About page
├── help.html               ← Help page
├── contact.html            ← Contact page
│
├── auth.js                 ← Authentication functions
├── scripts.js              ← Event management
├── profile.js              ← Profile management
├── theme-toggle.js         ← Dark mode toggle
├── admin-login.js          ← Admin authentication (if exists)
│
└── style.css               ← All styling
```

---

This is a complete client-side event management system! The key is understanding that **everything runs in the browser** - there's no server involved. All data is local to each user's device.
