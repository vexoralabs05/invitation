(() => {
  'use strict';

  const config = window.VEXORA_SUPABASE_CONFIG || {};
  const status = document.querySelector('[data-auth-status]');
  const setStatus = (message, isError = false) => {
    if (!status) return;
    status.textContent = message;
    status.dataset.state = isError ? 'error' : 'success';
    status.hidden = false;
  };

  if (!window.supabase || (!window.VEXORA_DEMO_MODE && (!config.url || !config.anonKey))) {
    setStatus('Account services are unavailable. Check the Supabase SDK and public project configuration, then reload this page.', true);
    return;
  }

  const client = window.supabase.createClient(config.url, config.anonKey);
  const loginForm = document.querySelector('[data-auth-form="login"]');
  const registerForm = document.querySelector('[data-auth-form="register"]');
  const resetForm = document.querySelector('[data-auth-form="reset"]');
  const updatePasswordForm = document.querySelector('[data-auth-form="update-password"]');
  const requestPanel = document.querySelector('[data-reset-request-panel]');
  const updatePanel = document.querySelector('[data-reset-update-panel]');

  const friendlyError = (error) => {
    const message = error?.message || 'Something went wrong. Please try again.';
    if (/invalid login credentials/i.test(message)) return 'Email or password is incorrect.';
    if (/email not confirmed/i.test(message)) return 'Please confirm your email address before signing in.';
    if (/already registered/i.test(message)) return 'This email already has an account. Please log in instead.';
    if (/password should be at least/i.test(message)) return 'Choose a stronger password with at least 8 characters.';
    return message;
  };

  const setBusy = (form, busy) => {
    const button = form?.querySelector('button[type="submit"]');
    if (!button) return;
    button.disabled = busy;
    button.dataset.originalText ||= button.textContent;
    button.textContent = busy ? 'Please wait…' : button.dataset.originalText;
  };

  const redirectByRole = async (user) => {
    const { data: profile, error } = await client
      .from('profiles').select('role').eq('id', user.id).maybeSingle();
    if (error) throw new Error('Signed in, but could not verify your account role: ' + error.message);
    if (!profile) throw new Error('Your account profile is still being prepared. Please wait briefly and sign in again.');
    window.location.replace(
      profile.role === 'super_admin' || profile.role === 'admin'
        ? '/pages/admin.html'
        : '/pages/dashboard.html'
    );
  };

  // Never allow a failed/missing JavaScript handler to submit credentials in a URL.
  [loginForm, registerForm, resetForm, updatePasswordForm].filter(Boolean)
    .forEach((form) => form.setAttribute('method', 'post'));

  if (loginForm) loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    setBusy(loginForm, true);
    const data = new FormData(loginForm);
    try {
      const { data: result, error } = await client.auth.signInWithPassword({
        email: String(data.get('email') || '').trim(),
        password: String(data.get('password') || '')
      });
      if (error) throw error;
      setStatus('Login successful. Checking your account permissions…');
      loginForm.reset();
      await redirectByRole(result.user);
    } catch (error) {
      setStatus(friendlyError(error), true);
    } finally {
      setBusy(loginForm, false);
    }
  });

  if (registerForm) registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    setBusy(registerForm, true);
    const data = new FormData(registerForm);
    const password = String(data.get('password') || '');
    if (password.length < 8) {
      setStatus('Use a password with at least 8 characters.', true);
      setBusy(registerForm, false);
      return;
    }
    if (password !== String(data.get('confirm_password') || '')) {
      setStatus('The passwords do not match.', true);
      setBusy(registerForm, false);
      return;
    }
    try {
      const { data: result, error } = await client.auth.signUp({
        email: String(data.get('email') || '').trim(),
        password,
        options: {
          data: { full_name: String(data.get('full_name') || '').trim() },
          emailRedirectTo: window.location.origin + '/pages/login.html'
        }
      });
      if (error) throw error;
      if (result.session) {
        setStatus('Your account has been created. Opening your customer workspace…');
        await redirectByRole(result.user);
      } else {
        setStatus('Account created. Check your email for the confirmation link, then log in.');
      }
      registerForm.reset();
    } catch (error) {
      setStatus(friendlyError(error), true);
    } finally {
      setBusy(registerForm, false);
    }
  });

  if (resetForm) resetForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    setBusy(resetForm, true);
    const data = new FormData(resetForm);
    try {
      const { error } = await client.auth.resetPasswordForEmail(
        String(data.get('email') || '').trim(),
        { redirectTo: window.location.origin + '/pages/reset-password.html' }
      );
      if (error) throw error;
      setStatus('If an account exists for that email, a password reset link has been sent.');
    } catch (error) {
      setStatus(friendlyError(error), true);
    } finally {
      setBusy(resetForm, false);
    }
  });

  if (updatePasswordForm) updatePasswordForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    setBusy(updatePasswordForm, true);
    const data = new FormData(updatePasswordForm);
    const password = String(data.get('password') || '');
    if (password.length < 8 || password !== String(data.get('confirm_password') || '')) {
      setStatus(password.length < 8 ? 'Use a password with at least 8 characters.' : 'The passwords do not match.', true);
      setBusy(updatePasswordForm, false);
      return;
    }
    try {
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
      updatePasswordForm.reset();
      setStatus('Password updated successfully. You can now sign in with your new password.');
      await client.auth.signOut();
      window.setTimeout(() => window.location.replace('/pages/login.html'), 1600);
    } catch (error) {
      setStatus(friendlyError(error), true);
    } finally {
      setBusy(updatePasswordForm, false);
    }
  });

  if (updatePasswordForm) {
    client.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        if (requestPanel) requestPanel.hidden = true;
        if (updatePanel) updatePanel.hidden = false;
        setStatus('Choose a new password for your account.');
      }
    });
  }
})();