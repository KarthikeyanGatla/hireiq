'use client';

import React, { useState } from 'react';
import { signIn, useSession } from 'next-auth/react';

export default function SetupPage() {
  const { data: session } = useSession();
  const [sheetMode, setSheetMode] = useState<'new' | 'existing'>('new');
  const [existingUrl, setExistingUrl] = useState('');
  const [isFinishing, setIsFinishing] = useState(false);

  const handleFinish = async () => {
    setIsFinishing(true);
    let spreadsheetId = '';
    
    if (sheetMode === 'existing') {
      const match = existingUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);
      if (match) {
        spreadsheetId = match[1];
      } else {
        alert("Invalid Google Sheets URL");
        setIsFinishing(false);
        return;
      }
    }

    try {
      const res = await fetch('/api/sheets/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ spreadsheetId })
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('hireiq_sheet_id', data.spreadsheetId);
        localStorage.setItem('hireiq_sheet_url', data.spreadsheetUrl);
        window.location.href = '/dashboard';
      } else {
        alert("Failed to connect to Google Sheets");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsFinishing(false);
    }
  };
  return (
    <div className="bg-background text-on-background min-h-screen flex flex-col font-body-lg text-body-lg antialiased">
      {/* Header */}
      <header className="flex items-center justify-between px-xl h-20 border-b border-surface-variant shrink-0">
        <div className="flex-1">
          <span className="font-h2 text-h2 tracking-tight text-primary">HireIQ</span>
        </div>
        <div className="flex-1 text-center">
          <h1 className="font-h3 text-h3 text-on-background">Setup Your Tracker</h1>
        </div>
        <div className="flex-1"></div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-1 w-full max-w-3xl mx-auto py-xl px-md lg:px-0">
        <div className="relative flex flex-col">
          {/* STEP 1: Active */}
          <div className="flex gap-lg relative min-h-[120px] pb-xl">
            {/* Connector Line & Node */}
            <div className="relative flex flex-col items-center w-8 shrink-0">
              <div className="w-8 h-8 rounded-full border-2 border-primary flex items-center justify-center bg-background z-10">
                <div className="w-3 h-3 rounded-full bg-primary"></div>
              </div>
              <div className="absolute top-8 bottom-0 w-[2px] bg-surface-variant"></div>
            </div>
            {/* Content Card */}
            <div className="flex-1">
              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-lg flex flex-col gap-md">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-md">
                    <div className="w-12 h-12 rounded-lg bg-surface flex items-center justify-center border border-outline-variant">
                      <span className="material-symbols-outlined text-[32px] text-error" style={{ fontVariationSettings: "'FILL' 1" }}>mail</span>
                    </div>
                    <div>
                      <h2 className="font-h3 text-h3 text-on-background">Connect your Gmail account</h2>
                      <p className="font-body-sm text-body-sm text-on-surface-variant mt-xs">We need access to scan your inbox for job-related correspondence. Your privacy is protected.</p>
                    </div>
                  </div>
                  {session ? (
                    <div className="flex items-center gap-xs text-secondary font-body-sm text-body-sm bg-surface px-sm py-xs rounded-full border border-secondary/50">
                      <div className="w-2 h-2 rounded-full bg-secondary"></div>
                      Connected ✓
                    </div>
                  ) : (
                    <div className="flex items-center gap-xs text-outline font-body-sm text-body-sm bg-surface px-sm py-xs rounded-full border border-outline-variant">
                      <div className="w-2 h-2 rounded-full bg-outline"></div>
                      Not connected
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-lg mt-sm">
                  {!session ? (
                    <button 
                      onClick={() => signIn("google")}
                      className="bg-error-container text-on-error-container font-button text-button px-lg py-sm rounded-full flex items-center gap-sm hover:opacity-90 transition-opacity"
                    >
                      Connect Gmail <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                    </button>
                  ) : (
                    <div className="bg-surface-variant text-on-surface-variant font-button text-button px-lg py-sm rounded-full flex items-center gap-sm">
                      Gmail Connected
                    </div>
                  )}
                  <div className="flex items-center gap-xs text-on-surface-variant font-body-sm text-body-sm">
                    <span className="material-symbols-outlined text-[16px]">lock</span> Read-only access
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* STEP 2: Locked */}
          <div className="flex gap-lg relative min-h-[120px] pb-xl opacity-40 pointer-events-none">
            {/* Connector Line & Node */}
            <div className="relative flex flex-col items-center w-8 shrink-0">
              <div className="w-8 h-8 rounded-full border-2 border-surface-variant flex items-center justify-center bg-background z-10"></div>
              <div className="absolute top-8 bottom-0 w-[2px] bg-surface-variant"></div>
            </div>
            {/* Content Card */}
            <div className="flex-1">
              <div className="bg-surface-container-low border border-surface-variant rounded-xl p-lg flex flex-col gap-lg">
                <div className="flex items-center gap-md">
                  <div className="w-10 h-10 rounded-full bg-surface-variant flex items-center justify-center">
                    <span className="material-symbols-outlined text-on-surface-variant text-[20px]">filter_alt</span>
                  </div>
                  <h2 className="font-h3 text-h3 text-on-background">What should we track?</h2>
                </div>
                {/* Toggles */}
                <div className="grid grid-cols-2 gap-md">
                  <div className="flex items-center justify-between bg-surface p-md rounded-lg border border-outline-variant/50">
                    <span className="font-body-sm text-body-sm text-on-background">Job confirmations</span>
                    <div className="w-10 h-5 bg-primary rounded-full relative">
                      <div className="absolute right-1 top-1 w-3 h-3 bg-on-primary rounded-full"></div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between bg-surface p-md rounded-lg border border-outline-variant/50">
                    <span className="font-body-sm text-body-sm text-on-background">Interview invites</span>
                    <div className="w-10 h-5 bg-primary rounded-full relative">
                      <div className="absolute right-1 top-1 w-3 h-3 bg-on-primary rounded-full"></div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between bg-surface p-md rounded-lg border border-outline-variant/50">
                    <span className="font-body-sm text-body-sm text-on-background">Rejections</span>
                    <div className="w-10 h-5 bg-primary rounded-full relative">
                      <div className="absolute right-1 top-1 w-3 h-3 bg-on-primary rounded-full"></div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between bg-surface p-md rounded-lg border border-outline-variant/50">
                    <span className="font-body-sm text-body-sm text-on-background">Offers</span>
                    <div className="w-10 h-5 bg-primary rounded-full relative">
                      <div className="absolute right-1 top-1 w-3 h-3 bg-on-primary rounded-full"></div>
                    </div>
                  </div>
                </div>
                {/* Tags & Slider */}
                <div className="flex flex-col gap-sm">
                  <label className="font-label-caps text-label-caps text-on-surface-variant uppercase">Keywords to watch</label>
                  <div className="flex flex-wrap gap-sm bg-surface p-sm rounded-lg border border-outline-variant/50 min-h-[48px] items-center">
                    <span className="bg-surface-variant text-on-background font-body-sm text-body-sm px-sm py-xs rounded flex items-center gap-xs">
                      [application received] <span className="material-symbols-outlined text-[14px]">close</span>
                    </span>
                  </div>
                </div>
                <div className="flex flex-col gap-sm">
                  <div className="flex justify-between items-center">
                    <label className="font-label-caps text-label-caps text-on-surface-variant uppercase">Scan last N days</label>
                    <span className="font-body-sm text-body-sm text-primary">30 days</span>
                  </div>
                  <div className="h-2 bg-surface-variant rounded-full w-full overflow-hidden">
                    <div className="h-full bg-primary w-1/3"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* STEP 3 */}
          <div className={`flex gap-lg relative min-h-[120px] ${!session ? 'opacity-40 pointer-events-none' : ''}`}>
            {/* Connector Node (End) */}
            <div className="relative flex flex-col items-center w-8 shrink-0">
              <div className="w-8 h-8 rounded-full border-2 border-surface-variant flex items-center justify-center bg-background z-10"></div>
            </div>
            {/* Content Card */}
            <div className="flex-1">
              <div className="bg-surface-container-low border border-surface-variant rounded-xl p-lg flex flex-col gap-lg">
                <div className="flex items-center gap-md">
                  <div className="w-10 h-10 rounded-full bg-surface-variant flex items-center justify-center">
                    <span className="material-symbols-outlined text-on-surface-variant text-[20px]">table_chart</span>
                  </div>
                  <h2 className="font-h3 text-h3 text-on-background">Where should we store your data?</h2>
                </div>
                {/* Radio Cards */}
                <div className="grid grid-cols-2 gap-md">
                  <div 
                    onClick={() => setSheetMode('new')}
                    className={`border-2 rounded-lg p-md flex items-center gap-sm cursor-pointer ${sheetMode === 'new' ? 'border-primary bg-primary/10' : 'border-outline-variant bg-surface'}`}
                  >
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${sheetMode === 'new' ? 'border-primary' : 'border-outline-variant'}`}>
                      {sheetMode === 'new' && <div className="w-2 h-2 bg-primary rounded-full"></div>}
                    </div>
                    <span className={`font-body-sm text-body-sm font-medium ${sheetMode === 'new' ? 'text-on-background' : 'text-on-surface-variant'}`}>Create new Sheet</span>
                  </div>
                  <div 
                    onClick={() => setSheetMode('existing')}
                    className={`border-2 rounded-lg p-md flex items-center gap-sm cursor-pointer ${sheetMode === 'existing' ? 'border-primary bg-primary/10' : 'border-outline-variant bg-surface'}`}
                  >
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${sheetMode === 'existing' ? 'border-primary' : 'border-outline-variant'}`}>
                      {sheetMode === 'existing' && <div className="w-2 h-2 bg-primary rounded-full"></div>}
                    </div>
                    <span className={`font-body-sm text-body-sm font-medium ${sheetMode === 'existing' ? 'text-on-background' : 'text-on-surface-variant'}`}>Use existing</span>
                  </div>
                </div>

                {sheetMode === 'existing' && (
                  <div className="flex flex-col gap-sm">
                    <label className="font-label-caps text-label-caps text-on-surface-variant uppercase">Google Sheets URL</label>
                    <input 
                      type="text" 
                      placeholder="https://docs.google.com/spreadsheets/d/..." 
                      className="bg-surface border border-outline-variant rounded-lg px-md py-sm text-on-background font-body-sm text-body-sm focus:outline-none focus:border-primary"
                      value={existingUrl}
                      onChange={(e) => setExistingUrl(e.target.value)}
                    />
                  </div>
                )}
                {/* Drag Chips */}
                <div className="flex flex-col gap-sm">
                  <label className="font-label-caps text-label-caps text-on-surface-variant uppercase">Columns to sync</label>
                  <div className="flex flex-wrap gap-sm">
                    <div className="bg-surface border border-outline-variant rounded px-sm py-xs flex items-center gap-xs font-body-sm text-body-sm text-on-background">
                      <span className="material-symbols-outlined text-[16px] text-outline">drag_indicator</span> Company
                    </div>
                    <div className="bg-surface border border-outline-variant rounded px-sm py-xs flex items-center gap-xs font-body-sm text-body-sm text-on-background">
                      <span className="material-symbols-outlined text-[16px] text-outline">drag_indicator</span> Role
                    </div>
                    <div className="bg-surface border border-outline-variant rounded px-sm py-xs flex items-center gap-xs font-body-sm text-body-sm text-on-background">
                      <span className="material-symbols-outlined text-[16px] text-outline">drag_indicator</span> Status
                    </div>
                    <div className="bg-surface border border-outline-variant rounded px-sm py-xs flex items-center gap-xs font-body-sm text-body-sm text-on-background">
                      <span className="material-symbols-outlined text-[16px] text-outline">drag_indicator</span> Date Applied
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Action Area */}
        <div className="mt-xl pt-lg border-t border-surface-variant flex justify-end">
          <button 
            onClick={handleFinish}
            disabled={!session || isFinishing || (sheetMode === 'existing' && !existingUrl)}
            className={`font-button text-button px-lg py-md rounded-lg flex items-center gap-sm transition-opacity ${!session || (sheetMode === 'existing' && !existingUrl) ? 'bg-surface-variant text-on-surface-variant opacity-50 cursor-not-allowed' : 'bg-primary text-on-primary hover:opacity-90'}`}
          >
            {isFinishing ? 'Finishing...' : 'Finish Setup'} <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </button>
        </div>
      </main>
    </div>
  );
}
