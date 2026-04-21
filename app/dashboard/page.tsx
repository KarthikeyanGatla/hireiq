'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';

export default function DashboardPage() {
  const { data: session } = useSession();
  const [applications, setApplications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState({ scannedCount: 0, detectedCount: 0 });
  const [sheetPreview, setSheetPreview] = useState<any[]>([]);
  const [sheetUrl, setSheetUrl] = useState('');
  
  // New States for Integration Pass
  const [lastSyncTime, setLastSyncTime] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState('All');
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'warning' | 'error' } | null>(null);
  const [errorState, setErrorState] = useState<string | null>(null);
  const [nextSummaryTime, setNextSummaryTime] = useState('Not set');
  const [rowsWritten, setRowsWritten] = useState(0);

  const autoScanAttempted = React.useRef(false);

  const showToast = (message: string, type: 'success' | 'warning' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const url = localStorage.getItem('hireiq_sheet_url');
    if (url) setSheetUrl(url);

    const savedSummary = localStorage.getItem('hireiq_summary_config');
    if (savedSummary) {
      try {
        setNextSummaryTime(JSON.parse(savedSummary).deliveryTime || '18:00');
      } catch(e) {}
    }

    const spreadsheetId = localStorage.getItem('hireiq_sheet_id');
    if (spreadsheetId) {
      fetch(`/api/sheets/preview?spreadsheetId=${spreadsheetId}`)
        .then(res => res.json())
        .then(data => {
          if (data.preview) {
            setSheetPreview(data.preview);
            setApplications(prev => prev.length === 0 ? data.preview : prev);
          }
        })
        .catch(console.error);
    }
    
    // Check for auto-scan
    if (!autoScanAttempted.current) {
      const savedSync = localStorage.getItem('hireiq_last_sync');
      if (savedSync) {
        const syncTime = parseInt(savedSync, 10);
        setLastSyncTime(syncTime);
        const diffMins = (Date.now() - syncTime) / (1000 * 60);
        if (diffMins > 15) {
          setTimeout(() => handleSync(), 1000); // trigger slightly after mount
        }
      } else {
        // First ever load
        setTimeout(() => handleSync(), 1000);
      }
      autoScanAttempted.current = true;
    }
  }, []);

  const handleSync = async () => {
    if (isLoading) return;
    setIsLoading(true);
    setErrorState(null);
    try {
      const res = await fetch('/api/gmail/scan', { method: 'POST' });
      if (!res.ok) {
        if (res.status === 401) {
           showToast('Gmail authentication expired. Please reconnect.', 'warning');
           throw new Error("Gmail token expired");
        }
        throw new Error('Gmail scan failed. Please try again.');
      }
      
      const data = await res.json();
      setApplications(data.applications || []);
      setStats({
        scannedCount: data.scannedCount || 0,
        detectedCount: data.detectedCount || 0,
      });

      // Trigger Sheet Sync
      const spreadsheetId = localStorage.getItem('hireiq_sheet_id');
      if (spreadsheetId && data.applications?.length > 0) {
        const sheetRes = await fetch('/api/sheets/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ spreadsheetId, applications: data.applications })
        });
        
        if (sheetRes.ok) {
          const sheetData = await sheetRes.json();
          setRowsWritten(sheetData.rowsWritten || 0);
          showToast(`✓ ${data.applications.length} applications synced to Sheets!`, 'success');
          
          // Re-fetch preview
          const previewRes = await fetch(`/api/sheets/preview?spreadsheetId=${spreadsheetId}`);
          if (previewRes.ok) {
            const previewData = await previewRes.json();
            if (previewData.preview) setSheetPreview(previewData.preview);
          }
        } else {
           showToast('Failed to sync to Google Sheets', 'error');
           throw new Error('Sheets API sync failed');
        }
      } else if (data.applications?.length === 0) {
         showToast('✓ Scan complete. No new applications found.', 'success');
      }

      const now = Date.now();
      setLastSyncTime(now);
      localStorage.setItem('hireiq_last_sync', now.toString());

    } catch (err: any) {
      console.error(err);
      setErrorState(err.message || 'An unknown error occurred');
      showToast('Sync failed.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Helper for relative time
  const getRelativeTime = (time: number | null) => {
    if (!time) return 'Never';
    const mins = Math.floor((Date.now() - time) / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ago`;
  };

  return (
    <div className="bg-background text-on-surface font-body-sm text-body-sm flex min-h-screen">
      {/* SideNavBar */}
      <aside className="fixed left-0 top-0 h-screen flex flex-col py-6 w-64 border-r border-slate-800 bg-slate-950 font-inter text-sm transition-all duration-200 z-40 hidden md:flex">
        <div className="px-6 mb-8 flex items-center space-x-3">
          <div className="w-8 h-8 rounded bg-primary-container flex items-center justify-center text-on-primary-container font-black">H</div>
          <div>
            <h1 className="text-lg font-bold text-white leading-none">HireIQ</h1>
            <span className="text-[10px] text-slate-500 uppercase tracking-widest">Automation Suite</span>
          </div>
        </div>
        <div className="px-6 mb-6">
          <button className="w-full py-2 px-4 bg-primary text-on-primary font-button text-button rounded-lg hover:opacity-90 transition-opacity flex items-center justify-center gap-2 shadow-sm">
            <span className="material-symbols-outlined text-[18px]">add</span> New Pipeline
          </button>
        </div>
        <nav className="flex-1 flex flex-col space-y-1 px-4">
          {/* Active Tab */}
          <Link href="/dashboard" className="flex items-center px-4 py-3 rounded-lg bg-slate-900 text-blue-400 font-bold border-r-2 border-blue-500 hover:bg-slate-900">
            <span className="material-symbols-outlined mr-3">dashboard</span>
            Dashboard
          </Link>
          {/* Inactive Tabs */}
          <Link href="/dashboard" className="flex items-center px-4 py-3 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-900 opacity-50 cursor-not-allowed">
            <span className="material-symbols-outlined mr-3">account_tree</span>
            Pipeline (Soon)
          </Link>
          <Link href="/dashboard" className="flex items-center px-4 py-3 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-900 opacity-50 cursor-not-allowed">
            <span className="material-symbols-outlined mr-3">group</span>
            Talent (Soon)
          </Link>
          <Link href="/summary" className="flex items-center px-4 py-3 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-900 transition-colors">
            <span className="material-symbols-outlined mr-3">settings</span>
            Settings
          </Link>
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col md:ml-64 w-full">
        {/* TopAppBar */}
        <header className="flex justify-between items-center w-full px-8 h-16 docked full-width top-0 border-b border-slate-800 bg-slate-950 font-inter text-sm antialiased sticky z-30">
          <div className="flex items-center gap-6">
            <span className="md:hidden text-xl font-black tracking-tight text-blue-500">HireIQ</span>
            <nav className="flex space-x-6">
              <a className="text-blue-400 font-semibold active:scale-95 duration-200" href="#">Pipeline Status</a>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-surface-container-low px-3 py-1.5 rounded-full border border-outline-variant/50">
              <span className="w-2 h-2 rounded-full bg-secondary"></span>
              <span className="text-xs text-on-surface-variant font-medium">Live - syncing every 15 min</span>
            </div>
            <button 
              onClick={handleSync}
              disabled={isLoading}
              className="px-4 py-1.5 text-blue-500 hover:bg-slate-900 transition-colors rounded-lg font-button text-button flex items-center gap-2 disabled:opacity-50"
            >
              {isLoading ? (
                <span className="material-symbols-outlined text-[18px] animate-spin">refresh</span> 
              ) : (
                <span className="material-symbols-outlined text-[18px]">sync</span> 
              )}
              {isLoading ? 'Syncing...' : 'Sync Now'}
            </button>
            <div className="w-8 h-8 rounded-full bg-surface-variant overflow-hidden border border-outline-variant flex items-center justify-center font-bold text-on-surface">
              {session?.user?.image ? (
                <img alt="User Avatar" className="w-full h-full object-cover" src={session.user.image}/>
              ) : (
                session?.user?.name ? session.user.name.charAt(0).toUpperCase() : 'U'
              )}
            </div>
          </div>
        </header>

        {/* Main Canvas */}
        <main className="flex-1 p-xl w-full max-w-[1440px] mx-auto space-y-xl">
          {/* PIPELINE VISUALIZATION */}
          <section className="bg-surface-container border border-outline-variant rounded-xl p-lg flex items-center justify-between relative overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.12)]">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-50 pointer-events-none"></div>
            
            {/* Animated Dots connecting nodes */}
            <div className="absolute top-1/2 left-[10%] right-[10%] h-[2px] -translate-y-1/2 border-t-2 border-dashed border-outline-variant z-0 overflow-hidden">
               {isLoading && (
                 <div className="absolute top-[-2px] left-0 w-[50%] h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent animate-[slide_2s_linear_infinite]"></div>
               )}
            </div>
            
            <div className="flex items-center justify-between w-full z-10 relative">
              <div className={`bg-surface-container-high border rounded-lg p-4 w-48 text-center shadow-lg transition-transform hover:-translate-y-1 duration-200 ${isLoading ? 'border-primary shadow-[0_0_15px_rgba(173,198,255,0.2)]' : 'border-outline-variant'}`}>
                <div className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center mb-3 ${isLoading ? 'bg-primary-container text-primary' : 'bg-surface-variant text-on-surface'}`}>
                  <span className={`material-symbols-outlined ${isLoading ? 'animate-pulse' : ''}`}>mail</span>
                </div>
                <h4 className="font-button text-button text-on-surface mb-1">Gmail Inbox</h4>
                <div className="flex items-center justify-center gap-1.5 text-xs mb-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${lastSyncTime ? 'bg-secondary' : 'bg-outline'}`}></span>
                  <span className={`${lastSyncTime ? 'text-secondary' : 'text-outline'} font-medium`}>{lastSyncTime ? 'Connected' : 'Waiting'}</span>
                </div>
                <p className="text-xs text-on-surface-variant">Last run: {getRelativeTime(lastSyncTime)}</p>
              </div>
              <div className={`bg-surface-container-high border rounded-lg p-4 w-48 text-center shadow-lg transition-transform hover:-translate-y-1 duration-200 relative overflow-hidden ${isLoading ? 'border-primary shadow-[0_0_15px_rgba(173,198,255,0.2)]' : 'border-outline-variant'}`}>
                <div className="w-10 h-10 mx-auto bg-surface-variant rounded-full flex items-center justify-center mb-3">
                  <span className={`material-symbols-outlined text-primary ${isLoading ? 'animate-pulse' : ''}`}>memory</span>
                </div>
                <h4 className="font-button text-button text-on-surface mb-1">Extract Job Data</h4>
                <div className="flex items-center justify-center gap-1.5 text-xs mb-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${isLoading ? 'bg-primary animate-pulse' : 'bg-secondary'}`}></span>
                  <span className={`${isLoading ? 'text-primary' : 'text-secondary'} font-medium`}>{isLoading ? 'Extracting...' : 'Ready'}</span>
                </div>
                <p className="text-xs text-on-surface-variant">{stats.detectedCount} applications found</p>
              </div>
              <div className={`bg-surface-container-high border rounded-lg p-4 w-48 text-center shadow-lg transition-transform hover:-translate-y-1 duration-200 ${isLoading ? 'border-primary shadow-[0_0_15px_rgba(173,198,255,0.2)]' : 'border-outline-variant'}`}>
                <div className="w-10 h-10 mx-auto bg-surface-variant rounded-full flex items-center justify-center mb-3">
                  <span className={`material-symbols-outlined text-secondary ${isLoading ? 'animate-pulse' : ''}`}>table_view</span>
                </div>
                <h4 className="font-button text-button text-on-surface mb-1">Google Sheets</h4>
                <div className="flex items-center justify-center gap-1.5 text-xs mb-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${sheetUrl ? 'bg-secondary' : 'bg-error'}`}></span>
                  <span className={`${sheetUrl ? 'text-secondary' : 'text-error'} font-medium`}>{sheetUrl ? 'Synced' : 'Not Connected'}</span>
                </div>
                <p className="text-xs text-on-surface-variant">{rowsWritten > 0 ? `${rowsWritten} rows updated` : `${sheetPreview.length > 0 ? sheetPreview.length + ' rows' : 'No data'}`}</p>
              </div>
              <div className="bg-surface-container-high border border-outline-variant rounded-lg p-4 w-48 text-center shadow-lg transition-transform hover:-translate-y-1 duration-200 opacity-80">
                <div className="w-10 h-10 mx-auto bg-surface-variant rounded-full flex items-center justify-center mb-3">
                  <span className="material-symbols-outlined text-tertiary">summarize</span>
                </div>
                <h4 className="font-button text-button text-on-surface mb-1">Daily Summary</h4>
                <div className="flex items-center justify-center gap-1.5 text-xs mb-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-tertiary"></span>
                  <span className="text-tertiary font-medium">Scheduled</span>
                </div>
                <p className="text-xs text-on-surface-variant">Next: {nextSummaryTime}</p>
              </div>
            </div>
          </section>

          {/* TWO COLUMN LAYOUT */}
          <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-xl">
            {/* LEFT COLUMN: Extracted Applications Feed */}
            <section className="flex flex-col space-y-md">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-h2 text-h2 text-on-surface">Extracted Applications Feed <span className="text-outline font-normal text-lg">({applications.length})</span></h2>
              </div>
              <div className="flex gap-2 mb-4 overflow-x-auto pb-2 scrollbar-hide">
                <button onClick={() => setActiveTab('All')} className={`px-4 py-1.5 rounded-full font-label-caps text-label-caps whitespace-nowrap transition-colors ${activeTab === 'All' ? 'bg-primary-container text-on-primary-container' : 'border border-outline-variant text-on-surface-variant hover:bg-surface-variant'}`}>All</button>
                <button onClick={() => setActiveTab('Applied')} className={`px-4 py-1.5 rounded-full font-label-caps text-label-caps whitespace-nowrap transition-colors ${activeTab === 'Applied' ? 'bg-secondary-container text-on-secondary-container' : 'border border-outline-variant text-on-surface-variant hover:bg-surface-variant'}`}>Applied</button>
                <button onClick={() => setActiveTab('Interview')} className={`px-4 py-1.5 rounded-full font-label-caps text-label-caps whitespace-nowrap transition-colors ${activeTab === 'Interview' ? 'bg-tertiary-container text-on-tertiary-container' : 'border border-outline-variant text-on-surface-variant hover:bg-surface-variant'}`}>Interview</button>
                <button onClick={() => setActiveTab('Rejected')} className={`px-4 py-1.5 rounded-full font-label-caps text-label-caps whitespace-nowrap transition-colors ${activeTab === 'Rejected' ? 'bg-error-container text-on-error-container' : 'border border-outline-variant text-on-surface-variant hover:bg-surface-variant'}`}>Rejected</button>
              </div>

              <div className="space-y-4">
                {errorState ? (
                   <div className="bg-error-container/20 border border-error/30 rounded-xl p-6 text-center">
                     <span className="material-symbols-outlined text-error text-3xl mb-2">error</span>
                     <h3 className="text-error font-medium mb-1">Sync Failed</h3>
                     <p className="text-on-surface-variant text-sm mb-4">{errorState}</p>
                     <button onClick={handleSync} className="px-4 py-2 bg-error text-on-error rounded-lg text-sm font-medium hover:bg-error/90 transition-colors">
                       Retry Sync
                     </button>
                   </div>
                ) : applications.length === 0 && !isLoading ? (
                   <p className="text-on-surface-variant italic p-4 text-center">No applications found yet. Click Sync Now to scan.</p>
                ) : isLoading ? (
                   <div className="bg-surface-container border border-outline-variant rounded-xl p-8 flex flex-col items-center justify-center">
                     <span className="material-symbols-outlined text-primary text-3xl animate-spin mb-3">refresh</span>
                     <p className="text-primary italic text-center">Scanning inbox and extracting data with AI...</p>
                   </div>
                ) : (
                  applications
                    .filter(app => activeTab === 'All' || app.application_status === activeTab)
                    .map((app, i) => (
                    <div key={i} className="bg-surface-container border border-outline-variant rounded-xl p-6 hover:-translate-y-1 hover:border-primary/50 transition-all duration-200 group relative">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded bg-surface-bright flex items-center justify-center text-white font-bold border border-outline-variant">
                            {app.company_name ? app.company_name.charAt(0) : '?'}
                          </div>
                          <div>
                            <h3 className="font-h3 text-h3 text-white leading-tight">{app.company_name}</h3>
                            <span className="text-on-surface-variant font-body-sm text-body-sm">{app.job_role}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-1 rounded font-label-caps text-label-caps border ${
                            app.application_status === 'Applied' ? 'bg-secondary-container/20 text-secondary border-secondary/20' :
                            app.application_status === 'Interview' ? 'bg-tertiary-container/20 text-tertiary border-tertiary/20' :
                            app.application_status === 'Rejected' ? 'bg-error-container/20 text-error border-error/20' :
                            app.application_status === 'Offer' ? 'bg-primary-container/20 text-primary border-primary/20' :
                            'bg-surface-variant text-on-surface-variant border-outline-variant'
                          }`}>
                            {app.application_status}
                          </span>
                          <span className="text-outline text-xs">{app.email_date}</span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
                
                {!isLoading && !errorState && applications.filter(app => activeTab === 'All' || app.application_status === activeTab).length === 0 && applications.length > 0 && (
                   <p className="text-on-surface-variant italic p-4 text-center">No applications match the "{activeTab}" filter.</p>
                )}
              </div>
            </section>

            {/* RIGHT COLUMN: Stats & Preview */}
            <section className="space-y-xl">
              <div>
                <h2 className="font-h3 text-h3 text-on-surface mb-4">Extraction Stats</h2>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-surface-container border border-outline-variant rounded-xl p-5 flex flex-col justify-between">
                    <span className="text-outline font-label-caps text-label-caps mb-2">Total Scanned</span>
                    <div className="font-h1 text-h1 text-white">{stats.scannedCount}</div>
                  </div>
                  <div className="bg-surface-container border border-outline-variant rounded-xl p-5 flex flex-col justify-between">
                    <span className="text-outline font-label-caps text-label-caps mb-2">Detected</span>
                    <div className="font-h1 text-h1 text-primary">{stats.detectedCount}</div>
                  </div>
                  <div className="bg-surface-container border border-outline-variant rounded-xl p-5 flex flex-col justify-between">
                    <span className="text-outline font-label-caps text-label-caps mb-2">Success Rate</span>
                    <div className="flex items-end gap-3">
                      <div className="font-h2 text-h2 text-white">
                        {stats.scannedCount > 0 ? ((stats.detectedCount / stats.scannedCount) * 100).toFixed(1) : '0'}%
                      </div>
                      <div className="flex-1 h-1.5 bg-surface-variant rounded-full mb-2 overflow-hidden">
                        <div 
                          className="h-full bg-primary rounded-full transition-all duration-500"
                          style={{ width: `${stats.scannedCount > 0 ? (stats.detectedCount / stats.scannedCount) * 100 : 0}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                  <div className="bg-surface-container border border-outline-variant rounded-xl p-5 flex flex-col justify-between">
                    <span className="text-outline font-label-caps text-label-caps mb-2">Last Run</span>
                    <div className="font-h2 text-h2 text-white">{getRelativeTime(lastSyncTime)}</div>
                  </div>
                </div>
              </div>

              <div className="bg-surface-container border border-outline-variant rounded-xl overflow-hidden flex flex-col">
                <div className="p-5 border-b border-outline-variant flex justify-between items-center bg-surface-container-high">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-secondary text-[20px]">table_view</span>
                    <h3 className="font-h3 text-h3 text-on-surface text-base">Google Sheet Preview</h3>
                  </div>
                  <a 
                    href={sheetUrl || '#'} 
                    target="_blank" 
                    rel="noreferrer" 
                    className={`px-3 py-1.5 border border-outline-variant rounded-lg text-on-surface hover:bg-surface-variant font-button text-button transition-colors flex items-center gap-2 ${!sheetUrl ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}`}
                  >
                    Open Sheet <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                  </a>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container-low border-b border-outline-variant/50">
                        <th className="px-5 py-3 text-xs font-semibold text-outline uppercase tracking-wider">Company</th>
                        <th className="px-5 py-3 text-xs font-semibold text-outline uppercase tracking-wider">Role</th>
                        <th className="px-5 py-3 text-xs font-semibold text-outline uppercase tracking-wider">Status</th>
                        <th className="px-5 py-3 text-xs font-semibold text-outline uppercase tracking-wider">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/30 text-sm">
                  {sheetPreview.length > 0 ? (
                    sheetPreview.map((row, i) => (
                      <tr key={i} className="hover:bg-surface-bright/30 transition-colors">
                        <td className="px-5 py-3 font-medium text-white flex items-center gap-2">
                          <div className="w-6 h-6 rounded bg-surface-bright flex items-center justify-center text-white font-bold text-[10px] border border-outline-variant">
                            {row.company_name ? row.company_name.charAt(0) : '?'}
                          </div>
                          {row.company_name}
                        </td>
                        <td className="px-5 py-3 text-on-surface-variant">{row.job_role}</td>
                        <td className="px-5 py-3">
                          <span className={`${
                            row.application_status === 'Applied' ? 'text-secondary' :
                            row.application_status === 'Interview' ? 'text-tertiary' :
                            row.application_status === 'Rejected' ? 'text-error' :
                            row.application_status === 'Offer' ? 'text-primary' :
                            'text-on-surface-variant'
                          }`}>
                            {row.application_status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-outline">{row.email_date}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-on-surface-variant italic">
                        {sheetUrl ? 'No data in sheet yet. Click Sync Now.' : 'Connect a sheet in Setup.'}
                      </td>
                    </tr>
                  )}
                    </tbody>
                  </table>
                </div>
                <div className="p-4 border-t border-outline-variant bg-surface-container-low flex justify-center">
                  <a 
                    href={sheetUrl || '#'} 
                    target="_blank" 
                    rel="noreferrer" 
                    className={`text-on-surface hover:text-white font-button text-button transition-colors px-4 py-2 hover:bg-surface-variant rounded-lg ${!sheetUrl ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}`}
                  >
                    View Full Sheet
                  </a>
                </div>
              </div>
            </section>
          </div>
        </main>
      </div>

      {/* Floating Action Button */}
      <button className="fixed bottom-8 right-8 w-14 h-14 bg-primary text-on-primary rounded-full shadow-[0_0_20px_rgba(173,198,255,0.4)] flex items-center justify-center hover:scale-105 hover:bg-primary-fixed transition-all z-40 group border border-primary-fixed/50">
        <span className="material-symbols-outlined text-[28px] group-hover:rotate-90 transition-transform duration-300">add</span>
      </button>

      {/* Global Style for Line Animation */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes slide {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
      `}} />

      {/* Toast Notification */}
      {toast && (
        <div className={`fixed bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-3 px-6 py-3 rounded-lg shadow-2xl z-50 animate-in fade-in slide-in-from-bottom-4 transition-all ${
          toast.type === 'success' ? 'bg-secondary-container text-on-secondary-container border border-secondary/30' :
          toast.type === 'error' ? 'bg-error-container text-on-error-container border border-error/30' :
          'bg-tertiary-container text-on-tertiary-container border border-tertiary/30'
        }`}>
          <span className="material-symbols-outlined text-[20px]">
            {toast.type === 'success' ? 'check_circle' : toast.type === 'error' ? 'error' : 'warning'}
          </span>
          <span className="font-medium text-sm">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
