import { redirect } from 'next/navigation';

export default function SettingsPage() {
  // Settings are accessed via the modal in the dashboard
  redirect('/dashboard');
}
