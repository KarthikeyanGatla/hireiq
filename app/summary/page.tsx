'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';

export default function SummaryPage() {
  const { data: session } = useSession();
  
  const [deliveryTime, setDeliveryTime] = useState('18:00');
  const [frequency, setFrequency] = useState('daily');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [includeNew, setIncludeNew] = useState(true);
  const [includePending, setIncludePending] = useState(true);
  const [includeUpdates, setIncludeUpdates] = useState(true);
  const [plainTextMode, setPlainTextMode] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [previewData, setPreviewData] = useState<any[]>([]);

  useEffect(() => {
    const spreadsheetId = localStorage.getItem('hireiq_sheet_id');
    if (spreadsheetId) {
      fetch(`/api/sheets/preview?spreadsheetId=${spreadsheetId}`)
        .then(res => res.json())
        .then(data => {
          if (data.preview) setPreviewData(data.preview);
        })
        .catch(console.error);
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem('hireiq_summary_config');
    if (saved) {
      try {
        const config = JSON.parse(saved);
        setDeliveryTime(config.deliveryTime || '18:00');
        setFrequency(config.frequency || 'daily');
        setRecipientEmail(config.recipientEmail || '');
        setIncludeNew(config.includeNew !== false);
        setIncludePending(config.includePending !== false);
        setIncludeUpdates(config.includeUpdates !== false);
        setPlainTextMode(config.plainTextMode || false);
      } catch (e) {
        console.error(e);
      }
    } else if (session?.user?.email && !recipientEmail) {
      setRecipientEmail(session.user.email);
    }
  }, [session]);

  const handleSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const config = { deliveryTime, frequency, recipientEmail, includeNew, includePending, includeUpdates, plainTextMode };
    localStorage.setItem('hireiq_summary_config', JSON.stringify(config));
    alert('Settings saved!');
  };

  const handleTestEmail = async () => {
    setIsSending(true);
    try {
      const spreadsheetId = localStorage.getItem('hireiq_sheet_id');
      if (!spreadsheetId) {
        alert("Please connect Google Sheets in Setup first.");
        setIsSending(false);
        return;
      }
      
      const res = await fetch('/api/summary/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ spreadsheetId, recipientEmail: recipientEmail || session?.user?.email })
      });
      
      if (res.ok) {
        alert('Test email sent successfully!');
      } else {
        const err = await res.json();
        alert(`Failed to send test email: ${err.error || 'Unknown error'}`);
      }
    } catch (err) {
      console.error(err);
      alert('Error sending test email.');
    } finally {
      setIsSending(false);
    }
  };
  return (
    <div className="bg-background text-on-background font-body-sm min-h-screen flex flex-col md:flex-row antialiased">
      {/* SideNavBar */}
      <nav className="hidden md:flex fixed left-0 top-0 h-screen flex-col py-6 bg-slate-950 text-blue-500 font-inter text-sm w-64 border-r border-slate-800 z-50 transition-all duration-200">
        <div className="px-6 mb-8 flex items-center space-x-3">
          <div className="w-8 h-8 rounded bg-blue-500 flex items-center justify-center text-white">
            <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>work</span>
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight leading-none">HireIQ</h1>
            <p className="text-xs text-slate-400 mt-1">Automation Suite</p>
          </div>
        </div>
        <div className="flex flex-col flex-grow w-full px-4 space-y-2">
          <Link href="/dashboard" className="flex items-center space-x-3 px-4 py-3 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-900 transition-colors">
            <span className="material-symbols-outlined">dashboard</span>
            <span>Dashboard</span>
          </Link>
          <Link href="/dashboard" className="flex items-center space-x-3 px-4 py-3 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-900 transition-colors opacity-50 cursor-not-allowed">
            <span className="material-symbols-outlined">account_tree</span>
            <span>Pipeline (Soon)</span>
          </Link>
          <Link href="/dashboard" className="flex items-center space-x-3 px-4 py-3 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-900 transition-colors opacity-50 cursor-not-allowed">
            <span className="material-symbols-outlined">group</span>
            <span>Talent (Soon)</span>
          </Link>
          <Link href="/summary" className="flex items-center space-x-3 px-4 py-3 rounded-lg text-blue-400 font-bold border-r-2 border-blue-500 bg-slate-900/50">
            <span className="material-symbols-outlined">settings</span>
            <span>Settings</span>
          </Link>
        </div>
        <div className="px-6 mt-auto">
          <button className="w-full py-2.5 px-4 bg-primary text-on-primary rounded-lg font-button text-button hover:bg-primary-container transition-colors flex items-center justify-center space-x-2">
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>New Pipeline</span>
          </button>
        </div>
      </nav>

      {/* TopAppBar Mobile */}
      <header className="md:hidden flex justify-between items-center w-full px-6 h-16 bg-slate-950 text-blue-500 font-inter text-sm antialiased docked full-width top-0 border-b border-slate-800 z-50">
        <div className="flex items-center space-x-2">
          <div className="text-xl font-black tracking-tight text-blue-500">HireIQ</div>
        </div>
        <div className="flex items-center space-x-4 text-slate-400">
          <span className="material-symbols-outlined">sync</span>
          <div className="w-8 h-8 rounded-full bg-slate-800 overflow-hidden border border-slate-700 flex items-center justify-center font-bold text-white">
            {session?.user?.image ? (
              <img alt="User Avatar" className="w-full h-full object-cover" src={session.user.image}/>
            ) : (
              session?.user?.name ? session.user.name.charAt(0).toUpperCase() : 'U'
            )}
          </div>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-grow flex flex-col md:ml-64 pt-16 md:pt-0 bg-background min-h-screen">
        <div className="px-xl py-lg border-b border-surface-variant flex justify-between items-end">
          <div>
            <p className="font-label-caps text-label-caps text-primary tracking-widest uppercase mb-2">Configuration</p>
            <h2 className="font-h1 text-h1 text-on-background">Daily Summary Preview</h2>
          </div>
        </div>

        <div className="flex-grow flex flex-col lg:flex-row p-lg gap-lg">
          {/* LEFT: Summary Settings */}
          <section className="w-full lg:w-2/5 flex flex-col gap-md">
            <div className="bg-[#1A1D27] rounded-[12px] border border-[#2A2D3E] p-lg">
              <h3 className="font-h3 text-h3 text-on-background mb-lg">Summary Settings</h3>
              <form className="space-y-6" onSubmit={handleSave}>
                <div>
                  <label className="block font-label-caps text-label-caps text-on-surface-variant mb-2 uppercase tracking-widest">Delivery Time</label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">schedule</span>
                    <input 
                      className="w-full bg-surface text-on-surface border border-outline-variant rounded-lg pl-10 pr-4 py-2 focus:border-primary focus:ring-1 focus:ring-primary transition-all font-body-sm text-body-sm" 
                      type="time" 
                      value={deliveryTime}
                      onChange={(e) => setDeliveryTime(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-label-caps text-label-caps text-on-surface-variant mb-3 uppercase tracking-widest">Frequency</label>
                  <div className="flex space-x-4">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input 
                        checked={frequency === 'daily'}
                        onChange={() => setFrequency('daily')}
                        className="form-radio text-primary bg-surface border-outline-variant focus:ring-primary focus:ring-offset-background" 
                        name="frequency" 
                        type="radio" 
                        value="daily"
                      />
                      <span className="font-body-sm text-body-sm text-on-surface">Daily</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input 
                        checked={frequency === 'weekly'}
                        onChange={() => setFrequency('weekly')}
                        className="form-radio text-primary bg-surface border-outline-variant focus:ring-primary focus:ring-offset-background" 
                        name="frequency" 
                        type="radio" 
                        value="weekly"
                      />
                      <span className="font-body-sm text-body-sm text-on-surface">Weekly</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block font-label-caps text-label-caps text-on-surface-variant mb-2 uppercase tracking-widest">Recipient Email</label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">mail</span>
                    <input 
                      className="w-full bg-surface text-on-surface border border-outline-variant rounded-lg pl-10 pr-4 py-2 focus:border-primary focus:ring-1 focus:ring-primary transition-all font-body-sm text-body-sm" 
                      type="email" 
                      value={recipientEmail}
                      onChange={(e) => setRecipientEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-label-caps text-label-caps text-on-surface-variant mb-3 uppercase tracking-widest">Include in Report</label>
                  <div className="space-y-3">
                    <label className="flex items-center space-x-3 cursor-pointer group">
                      <input checked={includeNew} onChange={(e) => setIncludeNew(e.target.checked)} className="form-checkbox rounded text-primary bg-surface border-outline-variant focus:ring-primary focus:ring-offset-background" type="checkbox"/>
                      <span className="font-body-sm text-body-sm text-on-surface group-hover:text-primary transition-colors">New applications</span>
                    </label>
                    <label className="flex items-center space-x-3 cursor-pointer group">
                      <input checked={includePending} onChange={(e) => setIncludePending(e.target.checked)} className="form-checkbox rounded text-primary bg-surface border-outline-variant focus:ring-primary focus:ring-offset-background" type="checkbox"/>
                      <span className="font-body-sm text-body-sm text-on-surface group-hover:text-primary transition-colors">Pending actions</span>
                    </label>
                    <label className="flex items-center space-x-3 cursor-pointer group">
                      <input checked={includeUpdates} onChange={(e) => setIncludeUpdates(e.target.checked)} className="form-checkbox rounded text-primary bg-surface border-outline-variant focus:ring-primary focus:ring-offset-background" type="checkbox"/>
                      <span className="font-body-sm text-body-sm text-on-surface group-hover:text-primary transition-colors">Status changes</span>
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-between py-2 border-t border-surface-variant">
                  <div>
                    <span className="block font-body-sm text-body-sm text-on-surface">Plain Text Mode</span>
                    <span className="block text-xs text-on-surface-variant mt-1">Send as raw text instead of HTML</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input checked={plainTextMode} onChange={(e) => setPlainTextMode(e.target.checked)} className="sr-only peer" type="checkbox"/>
                    <div className="w-11 h-6 bg-surface-variant rounded-full peer peer-focus:ring-2 peer-focus:ring-primary peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>
                
                <div className="mt-lg pt-lg border-t border-surface-variant">
                  <button type="submit" className="w-full bg-primary text-on-primary font-button text-button py-3 rounded-lg hover:bg-primary-container transition-colors flex items-center justify-center space-x-2">
                    <span className="material-symbols-outlined">save</span>
                    <span>Save Settings</span>
                  </button>
                </div>
              </form>
            </div>
          </section>

          {/* RIGHT: Email Preview */}
          <section className="w-full lg:w-3/5 flex flex-col gap-md">
            <div className="flex justify-between items-center mb-2 px-1">
              <h3 className="font-label-caps text-label-caps text-primary uppercase tracking-widest">Preview</h3>
              <button onClick={() => {
                const spreadsheetId = localStorage.getItem('hireiq_sheet_id');
                if (spreadsheetId) {
                  fetch(`/api/sheets/preview?spreadsheetId=${spreadsheetId}`)
                    .then(res => res.json())
                    .then(data => { if (data.preview) setPreviewData(data.preview); })
                    .catch(console.error);
                }
              }} className="text-on-surface-variant hover:text-primary transition-colors flex items-center space-x-1">
                <span className="material-symbols-outlined text-[16px]">refresh</span>
                <span className="font-button text-[12px]">Refresh Data</span>
              </button>
            </div>
            <div className="bg-surface-bright rounded-[12px] border border-outline-variant overflow-hidden shadow-[0_10px_30px_rgba(0,0,0,0.5)] flex flex-col">
              <div className="p-md border-b border-surface-variant bg-surface-container-high text-sm">
                <div className="flex items-center space-x-2 mb-1">
                  <span className="text-on-surface-variant w-16">From:</span>
                  <span className="text-on-surface font-medium">HireIQ &lt;noreply@hireiq.app&gt;</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-on-surface-variant w-16">Subject:</span>
                  <span className="text-on-surface font-medium">📊 Your Daily Job Search Summary — Apr 21</span>
                </div>
              </div>
              <div className="p-lg bg-white text-gray-800 flex-grow">
                <div className="max-w-2xl mx-auto space-y-6 font-sans">
                  <div className="bg-blue-600 text-white p-6 rounded-lg text-center">
                    <h1 className="text-2xl font-bold mb-2">HireIQ</h1>
                    <p className="text-blue-100">Daily Summary: April 21, 2024</p>
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2 mb-4">Recent Applications ({previewData.length})</h2>
                    <table className="w-full text-left text-sm text-gray-600">
                      <tbody>
                        {previewData.slice(0, 5).map((app, i) => (
                          <tr key={i} className="border-b border-gray-100">
                            <td className="py-2 font-medium text-gray-800">{app.job_role}</td>
                            <td className="py-2">{app.company_name}</td>
                            <td className="py-2 text-right text-gray-400">
                              <span className={`px-2 py-0.5 rounded text-xs ${
                                app.application_status === 'Applied' ? 'bg-green-100 text-green-700' :
                                app.application_status === 'Interview' ? 'bg-purple-100 text-purple-700' :
                                app.application_status === 'Rejected' ? 'bg-red-100 text-red-700' :
                                'bg-gray-100 text-gray-700'
                              }`}>{app.application_status}</span>
                            </td>
                          </tr>
                        ))}
                        {previewData.length === 0 && (
                          <tr><td colSpan={3} className="py-4 text-center italic text-gray-400">No applications synced yet. Click Refresh Data or Sync Now on the dashboard.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  {previewData.length > 0 && (
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2 mb-4">Pending Follow-ups</h2>
                    <ul className="space-y-3 text-sm">
                      {previewData.slice(0, 3).map((app, i) => (
                        <li key={i} className="flex items-center space-x-3 text-gray-700">
                          <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                          <span>Follow up with Recruiter at {app.company_name}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  )}
                  <p className="text-center text-xs text-gray-400 pt-4 border-t border-gray-100">
                    This is an automated message from HireIQ. Update your notification settings in your dashboard.
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-auto flex justify-end">
              <button 
                onClick={handleTestEmail}
                disabled={isSending}
                className="border border-[#2A2D3E] text-primary font-button text-button py-2 px-6 rounded-[8px] hover:bg-surface-variant transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSending ? (
                   <span className="material-symbols-outlined text-[18px] animate-spin">refresh</span>
                ) : (
                   <span className="material-symbols-outlined text-[18px]">send</span>
                )}
                <span>{isSending ? 'Sending...' : 'Send Test Email'}</span>
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
