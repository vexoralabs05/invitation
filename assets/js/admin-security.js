(() => {
  'use strict';

  const cfg = window.VEXORA_SUPABASE_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const panel = $('staff-security');
  const notice = $('security-notice');

  if (!panel || !window.supabase || (!window.VEXORA_DEMO_MODE && (!cfg.url || !cfg.anonKey))) return;

  const db = window.supabase.createClient(cfg.url, cfg.anonKey);
  const permissionLabels = {
    'customers.view': 'View assigned customers',
    'service_requests.review': 'Review service requests',
    'orders.manage': 'Manage orders',
    'customer_access.manage': 'Manage customer access',
    'invitations.manage': 'Manage invitations',
    'guests.manage': 'Manage guest lists',
    'rsvp.view': 'View RSVP responses',
    'finance.view': 'View event finances',
    'finance.manage': 'Manage event finances',
    'activity.view': 'View activity records'
  };

  let currentUser = null;
  let staff = [];
  let customers = [];

  const say = (message, isError = false) => {
    notice.hidden = false;
    notice.textContent = message;
    notice.classList.toggle('error', isError);
  };

  const setOptions = (select, rows, placeholder, labelFor) => {
    select.replaceChildren(new Option(placeholder, ''));
    rows.forEach((row) => select.add(new Option(labelFor(row), row.id)));
  };

  const selectedPermissions = () =>
    [...$('permission-options').querySelectorAll('input[name="permission"]:checked')]
      .map((input) => input.value);

  async function loadDirectory() {
    const [staffResult, customerResult] = await Promise.all([
      db.from('profiles').select('id,full_name,email').eq('role', 'admin').order('created_at'),
      db.from('profiles').select('id,full_name,email').eq('role', 'customer').order('created_at')
    ]);

    if (staffResult.error) throw staffResult.error;
    if (customerResult.error) throw customerResult.error;

    staff = staffResult.data || [];
    customers = customerResult.data || [];

    const staffLabel = (row) => (row.full_name || 'Sub-admin') + ' · ' + (row.email || row.id);
    const customerLabel = (row) => (row.full_name || 'Customer') + ' · ' + (row.email || row.id);

    setOptions($('permission-admin'), staff, 'Choose sub-admin', staffLabel);
    setOptions($('assignment-admin'), staff, 'Choose sub-admin', staffLabel);
    setOptions($('assignment-customer'), customers, 'Choose customer', customerLabel);

    if (staff.length) {
      $('permission-admin').value = staff[0].id;
      $('assignment-admin').value = staff[0].id;
      await loadPermissions();
    } else {
      $('permission-options').querySelectorAll('input').forEach((input) => { input.checked = false; });
    }

    await loadAssignments();
  }

  async function loadPermissions() {
    const adminId = $('permission-admin').value;
    const inputs = [...$('permission-options').querySelectorAll('input[name="permission"]')];
    inputs.forEach((input) => { input.checked = false; input.disabled = !adminId; });
    if (!adminId) return;

    const { data, error } = await db
      .from('admin_permissions')
      .select('permission_key')
      .eq('admin_id', adminId);

    if (error) throw error;
    const granted = new Set((data || []).map((row) => row.permission_key));
    inputs.forEach((input) => { input.checked = granted.has(input.value); });
  }

  async function savePermissions(event) {
    event.preventDefault();
    const adminId = $('permission-admin').value;
    if (!adminId) return say('Select a sub-admin first.', true);

    const wanted = new Set(selectedPermissions());
    const { data: existing, error: readError } = await db
      .from('admin_permissions')
      .select('permission_key')
      .eq('admin_id', adminId);

    if (readError) return say(readError.message, true);

    const current = new Set((existing || []).map((row) => row.permission_key));
    const additions = [...wanted].filter((key) => !current.has(key));
    const removals = [...current].filter((key) => !wanted.has(key));

    if (additions.length) {
      const { error } = await db.from('admin_permissions').insert(
        additions.map((permission_key) => ({
          admin_id: adminId,
          permission_key,
          granted_by: currentUser.id
        }))
      );
      if (error) return say('Could not grant permissions: ' + error.message, true);
    }

    if (removals.length) {
      const { error } = await db.from('admin_permissions')
        .delete()
        .eq('admin_id', adminId)
        .in('permission_key', removals);
      if (error) return say('Some permissions could not be revoked: ' + error.message, true);
    }

    say('Permissions updated for ' + (staff.find((row) => row.id === adminId)?.email || 'the selected sub-admin') + '.');
    await loadPermissions();
  }

  async function loadAssignments() {
    const root = $('assignments-table');
    const { data, error } = await db
      .from('admin_customer_assignments')
      .select('id,admin_id,customer_id,created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;
    root.replaceChildren();

    if (!data?.length) {
      root.textContent = 'No customer assignments yet.';
      return;
    }

    const table = document.createElement('table');
    const head = document.createElement('tr');
    ['Sub-admin', 'Assigned customer', 'Action'].forEach((label) => {
      const th = document.createElement('th');
      th.textContent = label;
      head.append(th);
    });
    table.append(head);

    data.forEach((assignment) => {
      const row = document.createElement('tr');
      const staffCell = document.createElement('td');
      const customerCell = document.createElement('td');
      const actionCell = document.createElement('td');
      const admin = staff.find((item) => item.id === assignment.admin_id);
      const customer = customers.find((item) => item.id === assignment.customer_id);
      staffCell.textContent = admin?.full_name || admin?.email || assignment.admin_id;
      customerCell.textContent = customer?.full_name || customer?.email || assignment.customer_id;

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Remove';
      remove.addEventListener('click', async () => {
        remove.disabled = true;
        const { error: deleteError } = await db
          .from('admin_customer_assignments')
          .delete()
          .eq('id', assignment.id);
        if (deleteError) {
          remove.disabled = false;
          say(deleteError.message, true);
          return;
        }
        say('Customer assignment removed.');
        await loadAssignments();
      });

      actionCell.append(remove);
      row.append(staffCell, customerCell, actionCell);
      table.append(row);
    });

    root.append(table);
  }

  async function addAssignment(event) {
    event.preventDefault();
    const adminId = $('assignment-admin').value;
    const customerId = $('assignment-customer').value;
    if (!adminId || !customerId) return say('Choose both a sub-admin and a customer.', true);

    const { error } = await db.from('admin_customer_assignments').insert({
      admin_id: adminId,
      customer_id: customerId,
      assigned_by: currentUser.id
    });

    if (error) {
      say(error.code === '23505' ? 'This customer is already assigned to that sub-admin.' : error.message, true);
      return;
    }

    say('Customer assigned successfully.');
    $('assignment-customer').value = '';
    await loadAssignments();
  }

  async function start() {
    const { data: { session }, error: sessionError } = await db.auth.getSession();
    if (sessionError || !session) return;

    currentUser = session.user;
    const { data: profile, error } = await db
      .from('profiles')
      .select('role')
      .eq('id', currentUser.id)
      .single();

    if (error || profile?.role !== 'super_admin') return;

    panel.hidden = false;
    $('permission-admin').addEventListener('change', () => loadPermissions().catch((e) => say(e.message, true)));
    $('permission-form').addEventListener('submit', savePermissions);
    $('assignment-form').addEventListener('submit', addAssignment);

    await loadDirectory();
  }

  start().catch((error) => say(error.message || 'Could not load staff security settings.', true));
})();
