import React, { useState, useRef } from 'react';
import { 
  Shield, 
  Upload, 
  AlertTriangle, 
  Activity, 
  Users, 
  Server, 
  ChevronRight, 
  Search,
  FileText,
  Download,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { cn } from './lib/utils';
import { AnalysisResult, Finding, AttackPath } from './types';

const COLORS = ['#ef4444', '#f97316', '#eab308', '#3b82f6'];

export default function App() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'paths' | 'risks' | 'report'>('dashboard');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsAnalyzing(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      setResult(data);
    } catch (error) {
      console.error('Upload failed:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const severityData = result ? [
    { name: 'Critical', value: result.findings.filter(f => f.severity === 'Critical').length },
    { name: 'High', value: result.findings.filter(f => f.severity === 'High').length },
    { name: 'Medium', value: result.findings.filter(f => f.severity === 'Medium').length },
    { name: 'Low', value: result.findings.filter(f => f.severity === 'Low').length },
  ] : [];

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-orange-500/30">
      {/* Sidebar */}
      <div className="fixed left-0 top-0 h-full w-64 bg-[#111] border-r border-white/10 p-6 flex flex-col gap-8 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-orange-600 rounded-lg flex items-center justify-center">
            <Shield className="text-white w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">DomainSleuth</h1>
        </div>

        <nav className="flex flex-col gap-2">
          <NavItem 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')}
            icon={<Activity size={20} />}
            label="Dashboard"
          />
          <NavItem 
            active={activeTab === 'paths'} 
            onClick={() => setActiveTab('paths')}
            icon={<ChevronRight size={20} />}
            label="Attack Paths"
          />
          <NavItem 
            active={activeTab === 'risks'} 
            onClick={() => setActiveTab('risks')}
            icon={<AlertTriangle size={20} />}
            label="Misconfigurations"
          />
          <NavItem 
            active={activeTab === 'report'} 
            onClick={() => setActiveTab('report')}
            icon={<FileText size={20} />}
            label="Reporting"
          />
        </nav>

        <div className="mt-auto pt-6 border-t border-white/10">
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-3 bg-white text-black font-semibold rounded-xl flex items-center justify-center gap-2 hover:bg-gray-200 transition-colors"
          >
            <Upload size={18} />
            Import Data
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            className="hidden" 
            accept=".json"
          />
        </div>
      </div>

      {/* Main Content */}
      <main className="ml-64 p-8">
        {!result && !isAnalyzing ? (
          <div className="h-[80vh] flex flex-col items-center justify-center text-center max-w-2xl mx-auto">
            <div className="w-24 h-24 bg-orange-600/20 rounded-full flex items-center justify-center mb-8 animate-pulse">
              <Shield className="text-orange-500 w-12 h-12" />
            </div>
            <h2 className="text-4xl font-bold mb-4">Ready to Analyze</h2>
            <p className="text-gray-400 text-lg mb-8">
              Upload your SharpHound JSON data to begin mapping attack paths and identifying critical Active Directory misconfigurations.
            </p>
            <div className="grid grid-cols-3 gap-6 w-full">
              <FeatureCard icon={<Users />} title="Identity Mapping" desc="Visualize group nesting and permissions" />
              <FeatureCard icon={<ChevronRight />} title="Pathfinding" desc="Find paths to Domain Admin" />
              <FeatureCard icon={<AlertTriangle />} title="Risk Audit" desc="Detect DCSync, Roastable accounts" />
            </div>
          </div>
        ) : isAnalyzing ? (
          <div className="h-[80vh] flex flex-col items-center justify-center">
            <div className="relative w-24 h-24 mb-8">
              <div className="absolute inset-0 border-4 border-orange-600/20 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-orange-600 rounded-full border-t-transparent animate-spin"></div>
            </div>
            <h2 className="text-2xl font-bold mb-2">Analyzing Domain Data...</h2>
            <p className="text-gray-400">Building relationship graph and calculating risk scores.</p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div 
              key={activeTab}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'dashboard' && <Dashboard result={result!} severityData={severityData} />}
              {activeTab === 'paths' && <AttackPaths result={result!} />}
              {activeTab === 'risks' && <Misconfigurations result={result!} />}
              {activeTab === 'report' && <Reporting result={result!} />}
            </motion.div>
          </AnimatePresence>
        )}
      </main>
    </div>
  );
}

function NavItem({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200",
        active ? "bg-orange-600 text-white shadow-lg shadow-orange-600/20" : "text-gray-400 hover:text-white hover:bg-white/5"
      )}
    >
      {icon}
      <span className="font-medium">{label}</span>
    </button>
  );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="bg-[#111] border border-white/5 p-6 rounded-2xl text-left">
      <div className="text-orange-500 mb-4">{icon}</div>
      <h3 className="font-bold mb-2">{title}</h3>
      <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
    </div>
  );
}

function Dashboard({ result, severityData }: { result: AnalysisResult, severityData: any[] }) {
  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold mb-2">Security Overview</h2>
          <p className="text-gray-400">Real-time analysis of domain security posture.</p>
        </div>
        <div className="flex gap-4">
          <StatCard icon={<Users size={16} />} label="Users" value={result.summary.users} />
          <StatCard icon={<Server size={16} />} label="Computers" value={result.summary.computers} />
          <StatCard icon={<AlertTriangle size={16} />} label="Critical" value={result.summary.criticalRisks} color="text-red-500" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-[#111] border border-white/5 rounded-3xl p-8">
          <h3 className="text-xl font-bold mb-6">Risk Distribution</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                <XAxis dataKey="name" stroke="#666" />
                <YAxis stroke="#666" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111', border: '1px solid #333', borderRadius: '12px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#111] border border-white/5 rounded-3xl p-8">
          <h3 className="text-xl font-bold mb-6">Asset Composition</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { name: 'Users', value: result.summary.users },
                    { name: 'Groups', value: result.summary.groups },
                    { name: 'Computers', value: result.summary.computers },
                  ]}
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  <Cell fill="#3b82f6" />
                  <Cell fill="#a855f7" />
                  <Cell fill="#10b981" />
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111', border: '1px solid #333', borderRadius: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-6 text-sm text-gray-400">
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-blue-500"></div> Users</div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-purple-500"></div> Groups</div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-emerald-500"></div> Computers</div>
          </div>
        </div>
      </div>

      <div className="bg-[#111] border border-white/5 rounded-3xl p-8">
        <h3 className="text-xl font-bold mb-6">Top Critical Findings</h3>
        <div className="space-y-4">
          {result.findings.slice(0, 3).map(finding => (
            <div key={finding.id} className="flex items-start gap-4 p-4 bg-white/5 rounded-2xl border border-white/5 hover:border-red-500/50 transition-colors">
              <div className="p-3 bg-red-500/20 rounded-xl">
                <AlertTriangle className="text-red-500 w-6 h-6" />
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-center mb-1">
                  <h4 className="font-bold">{finding.title}</h4>
                  <span className="px-3 py-1 bg-red-500 text-white text-[10px] font-bold uppercase tracking-wider rounded-full">
                    {finding.severity}
                  </span>
                </div>
                <p className="text-sm text-gray-400">{finding.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color = "text-white" }: { icon: React.ReactNode, label: string, value: number, color?: string }) {
  return (
    <div className="bg-[#111] border border-white/5 px-6 py-4 rounded-2xl flex items-center gap-4">
      <div className="p-2 bg-white/5 rounded-lg text-gray-400">{icon}</div>
      <div>
        <div className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-1">{label}</div>
        <div className={cn("text-2xl font-bold", color)}>{value}</div>
      </div>
    </div>
  );
}

function AttackPaths({ result }: { result: AnalysisResult }) {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold mb-2">Attack Path Analysis</h2>
        <p className="text-gray-400">Visualizing how an attacker can escalate privileges to Domain Admin.</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {result.attackPaths.map((path, idx) => (
          <div key={idx} className="bg-[#111] border border-white/5 rounded-3xl p-8">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="px-4 py-2 bg-blue-500/10 text-blue-400 rounded-xl font-mono text-sm border border-blue-500/20">
                  {path.source}
                </div>
                <ChevronRight className="text-gray-600" />
                <div className="px-4 py-2 bg-red-500/10 text-red-400 rounded-xl font-mono text-sm border border-red-500/20">
                  {path.target}
                </div>
              </div>
              <span className="text-xs text-gray-500 uppercase tracking-widest font-bold">Path Depth: {path.steps.length}</span>
            </div>

            <div className="relative">
              <div className="absolute left-6 top-0 bottom-0 w-px bg-gradient-to-b from-blue-500 via-orange-500 to-red-500 opacity-30"></div>
              <div className="space-y-8">
                {path.steps.map((step, sIdx) => (
                  <div key={sIdx} className="relative flex items-center gap-6 pl-6">
                    <div className="absolute left-[-4px] w-2 h-2 rounded-full bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.5)]"></div>
                    <div className="bg-white/5 border border-white/5 p-4 rounded-2xl flex-1 hover:bg-white/10 transition-colors">
                      <p className="text-gray-300">{step}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Misconfigurations({ result }: { result: AnalysisResult }) {
  const [search, setSearch] = useState('');
  const filtered = result.findings.filter(f => 
    f.title.toLowerCase().includes(search.toLowerCase()) || 
    f.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold mb-2">Misconfiguration Audit</h2>
          <p className="text-gray-400">Detailed breakdown of security weaknesses detected in the domain.</p>
        </div>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
          <input 
            type="text" 
            placeholder="Search findings..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-[#111] border border-white/10 rounded-xl pl-12 pr-6 py-3 w-80 focus:outline-none focus:border-orange-500 transition-colors"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {filtered.map(finding => (
          <div key={finding.id} className="bg-[#111] border border-white/5 rounded-3xl p-8 hover:border-white/20 transition-all group">
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className={cn(
                  "p-3 rounded-2xl",
                  finding.severity === 'Critical' ? "bg-red-500/20 text-red-500" :
                  finding.severity === 'High' ? "bg-orange-500/20 text-orange-500" :
                  "bg-yellow-500/20 text-yellow-500"
                )}>
                  <AlertTriangle size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-bold">{finding.title}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={cn(
                      "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded",
                      finding.severity === 'Critical' ? "bg-red-500 text-white" :
                      finding.severity === 'High' ? "bg-orange-500 text-white" :
                      "bg-yellow-500 text-black"
                    )}>
                      {finding.severity}
                    </span>
                    <span className="text-xs text-gray-500">• ID: {finding.id}</span>
                  </div>
                </div>
              </div>
              <button className="p-2 text-gray-500 hover:text-white transition-colors">
                <Info size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">Description</h4>
                <p className="text-gray-400 leading-relaxed">{finding.description}</p>
              </div>
              <div className="bg-white/5 p-6 rounded-2xl border border-white/5">
                <h4 className="text-xs font-bold text-orange-500 uppercase tracking-widest mb-3">Remediation Guidance</h4>
                <p className="text-gray-300 leading-relaxed">{finding.remediation}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Reporting({ result }: { result: AnalysisResult }) {
  return (
    <div className="max-w-4xl mx-auto space-y-12 py-8">
      <div className="text-center space-y-4">
        <div className="inline-block px-4 py-1 bg-orange-600/10 text-orange-500 rounded-full text-xs font-bold uppercase tracking-widest border border-orange-600/20">
          Security Assessment Report
        </div>
        <h2 className="text-5xl font-bold">DomainSleuth Analysis</h2>
        <p className="text-gray-400 text-lg">Generated on {new Date().toLocaleDateString()} • Active Directory Security Audit</p>
      </div>

      <div className="grid grid-cols-2 gap-8">
        <div className="bg-[#111] border border-white/5 p-8 rounded-3xl space-y-6">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <Shield className="text-orange-500" size={20} />
            Executive Summary
          </h3>
          <p className="text-gray-400 leading-relaxed">
            The assessment identified {result.summary.criticalRisks} critical security risks that could lead to full domain compromise. 
            Attack path analysis revealed multiple escalation vectors from low-privileged accounts to Domain Admin privileges.
          </p>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Overall Risk Score</span>
              <span className="text-red-500 font-bold">High (8.4/10)</span>
            </div>
            <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
              <div className="h-full bg-red-500 w-[84%]"></div>
            </div>
          </div>
        </div>

        <div className="bg-[#111] border border-white/5 p-8 rounded-3xl space-y-6">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <Download className="text-orange-500" size={20} />
            Export Options
          </h3>
          <div className="grid grid-cols-1 gap-3">
            <ExportButton label="Download PDF Report" format="PDF" />
            <ExportButton label="Export JSON Data" format="JSON" />
            <ExportButton label="CSV Findings List" format="CSV" />
          </div>
        </div>
      </div>

      <div className="bg-[#111] border border-white/5 p-8 rounded-3xl">
        <h3 className="text-xl font-bold mb-6">Technical Findings Summary</h3>
        <table className="w-full text-left">
          <thead>
            <tr className="text-xs text-gray-500 uppercase tracking-widest border-b border-white/5">
              <th className="pb-4 font-bold">Finding</th>
              <th className="pb-4 font-bold">Severity</th>
              <th className="pb-4 font-bold">Status</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {result.findings.map(f => (
              <tr key={f.id} className="border-b border-white/5">
                <td className="py-4 font-medium">{f.title}</td>
                <td className="py-4">
                  <span className={cn(
                    "px-2 py-0.5 rounded text-[10px] font-bold",
                    f.severity === 'Critical' ? "bg-red-500/20 text-red-500" : "bg-orange-500/20 text-orange-500"
                  )}>
                    {f.severity}
                  </span>
                </td>
                <td className="py-4 text-gray-500">Open</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ExportButton({ label, format }: { label: string, format: string }) {
  return (
    <button className="flex items-center justify-between w-full px-6 py-4 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 transition-all group">
      <span className="font-medium">{label}</span>
      <span className="text-[10px] font-bold bg-white/10 px-2 py-1 rounded group-hover:bg-orange-600 transition-colors">{format}</span>
    </button>
  );
}
