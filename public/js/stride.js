// Mejora progresiva opcional (la aplicación funciona al 100% sin JavaScript)
document.addEventListener('DOMContentLoaded', function () {
  var toggleBtn = document.getElementById('togglePasswordBtn');
  var passwordInput = document.getElementById('loginPassword');
  var eyeIcon = document.getElementById('loginEye');

  if (toggleBtn && passwordInput && eyeIcon) {
    toggleBtn.addEventListener('click', function () {
      passwordInput.type = passwordInput.type === 'password' ? 'text' : 'password';
      eyeIcon.className = 'bi ' + (passwordInput.type === 'password' ? 'bi-eye' : 'bi-eye-slash');
    });
  }
});
