/* profile.js - User Profile Management */

// DOM Elements
const profileDisplay = document.getElementById('profileDisplay');
const profileEdit = document.getElementById('profileEdit');
const editProfileBtn = document.getElementById('editProfileBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const changePasswordBtn = document.getElementById('changePasswordBtn');
const deleteAccountBtn = document.getElementById('deleteAccountBtn');
const editProfileForm = document.getElementById('editProfileForm');
const changePasswordForm = document.getElementById('changePasswordForm');
const changePasswordModal = new bootstrap.Modal(document.getElementById('changePasswordModal'));

// Display elements
const displayUsername = document.getElementById('displayUsername');
const displayEmail = document.getElementById('displayEmail');
const displayStatus = document.getElementById('displayStatus');
const displayJoined = document.getElementById('displayJoined');
const displayAdminStatus = document.getElementById('displayAdminStatus');

// Edit form fields
const editUsername = document.getElementById('editUsername');
const editEmail = document.getElementById('editEmail');

// Change password fields
const currentPassword = document.getElementById('currentPassword');
const newPassword = document.getElementById('newPassword');
const confirmPassword = document.getElementById('confirmPassword');

// Initialize profile on page load
document.addEventListener('DOMContentLoaded', () => {
  const user = getCurrentUser();
  
  if (!user) {
    // Redirect to login if not authenticated
    window.location.href = 'login.html';
    return;
  }

  // Load and display profile
  loadProfileDisplay(user);
});

// Load and display user profile
function loadProfileDisplay(user) {
  displayUsername.textContent = user.username || '-';
  displayEmail.textContent = user.email || '-';
  displayStatus.textContent = 'Active';
  displayStatus.className = 'badge bg-success';
  
  // Display admin status
  if (user.isAdmin) {
    displayAdminStatus.textContent = 'Admin';
    displayAdminStatus.className = 'badge bg-danger';
  } else {
    displayAdminStatus.textContent = 'Regular User';
    displayAdminStatus.className = 'badge bg-secondary';
  }

  // Display join date
  const userData = loadUsers()[user.username];
  if (userData && userData.joinedDate) {
    const joinDate = new Date(userData.joinedDate);
    displayJoined.textContent = joinDate.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  } else {
    displayJoined.textContent = 'Today';
  }

  // Set edit form values
  editUsername.value = user.username;
  editUsername.disabled = true; // Username cannot be changed
  editEmail.value = user.email;
}

// Edit profile button
editProfileBtn.addEventListener('click', () => {
  profileDisplay.style.display = 'none';
  profileEdit.style.display = 'block';
  editEmail.focus();
});

// Cancel edit
cancelEditBtn.addEventListener('click', () => {
  profileDisplay.style.display = 'block';
  profileEdit.style.display = 'none';
  editProfileForm.reset();
});

// Save profile changes
editProfileForm.addEventListener('submit', (e) => {
  e.preventDefault();

  if (!editProfileForm.checkValidity()) {
    editProfileForm.classList.add('was-validated');
    return;
  }

  const user = getCurrentUser();
  if (!user) return;

  const users = loadUsers();
  const userEmail = editEmail.value.trim();

  // Check if email is already used by another user
  for (const username in users) {
    if (username !== user.username && users[username].email === userEmail) {
      alert('This email is already in use');
      return;
    }
  }

  // Update user email
  users[user.username].email = userEmail;
  saveUsers(users);

  // Refresh display
  const updatedUser = getCurrentUser();
  loadProfileDisplay(updatedUser);

  // Switch back to display mode
  profileDisplay.style.display = 'block';
  profileEdit.style.display = 'none';
  
  alert('Profile updated successfully!');
});

// Change password button
changePasswordBtn.addEventListener('click', () => {
  changePasswordForm.reset();
  changePasswordForm.classList.remove('was-validated');
  changePasswordModal.show();
});

// Change password form
changePasswordForm.addEventListener('submit', (e) => {
  e.preventDefault();

  if (!changePasswordForm.checkValidity()) {
    changePasswordForm.classList.add('was-validated');
    return;
  }

  const user = getCurrentUser();
  if (!user) return;

  const users = loadUsers();
  const userRecord = users[user.username];

  // Verify current password
  if (userRecord.pass !== simpleHash(currentPassword.value)) {
    alert('Current password is incorrect');
    currentPassword.classList.add('is-invalid');
    return;
  }

  // Check if passwords match
  if (newPassword.value !== confirmPassword.value) {
    alert('New passwords do not match');
    confirmPassword.classList.add('is-invalid');
    return;
  }

  // Check if new password is at least 6 characters
  if (newPassword.value.length < 6) {
    alert('New password must be at least 6 characters');
    newPassword.classList.add('is-invalid');
    return;
  }

  // Update password
  userRecord.pass = simpleHash(newPassword.value);
  saveUsers(users);

  alert('Password changed successfully!');
  changePasswordForm.reset();
  changePasswordForm.classList.remove('was-validated');
  changePasswordModal.hide();
});

// Delete account button
deleteAccountBtn.addEventListener('click', () => {
  if (!confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
    return;
  }

  if (!confirm('This will permanently delete your account and all associated data. Are you absolutely sure?')) {
    return;
  }

  const user = getCurrentUser();
  if (!user) return;

  const users = loadUsers();
  delete users[user.username];
  saveUsers(users);

  // Logout and redirect
  logoutUser();
  alert('Account deleted successfully');
  window.location.href = 'index.html';
});
