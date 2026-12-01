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

  if (!window.supabase || !config.url || !config.anonKey) {
    setStatus('Account services are not configured yet. Add the Supabase Project URL and public anon key to assets/js/supabase-config.js.', true);
    return;
  }

  const client = window.supabase.createClient(config.url, config.anonKey);
  const loginForm = document.querySelector('[data-auth-form="login"]');
  const registerForm = document.querySelector('[data-auth-form="register"]');
  const resetForm = document.querySelector('[data-auth-form="reset"]');

  const friendlyError = (error) => {
    const message = error && error.message ? error.message : 'Something went wrong. Please try again.';
    if (/invalid login credentials/i.test(message)) return 'Email or password is incorrect.';
    if (/email not confirmed/i.test(message)) return 'Please confirm your email address before signing in.';
    if (/already registered/i.test(message)) return 'This email already has an account. Please log in instead.';
    return message;
  };

  const setBusy = (form, busy) => {
    const button = form.querySelector('button[type="submit"]');
    if (!button) return;
    button.disabled = busy;
    button.dataset.originalText ||= button.textContent;
    button.textContent = busy ? 'Please wait…' : button.dataset.originalText;
  };

  const redirectByRole = async (user) => {
    // Read the authenticated user's own profile role before choosing a workspace.
    const { data: profile, error } = await client
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (error) {
      throw new Error('Signed in, but could not verify your account role: ' + error.message);
    }

    if (profile?.role === 'super_admin' || profile?.role === 'admin') {
      window.location.replace('/pages/admin.html');
      return;
    }

    window.location.replace('/pages/dashboard.html');
  };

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
        window.location.assign('/pages/dashboard.html');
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
})();
