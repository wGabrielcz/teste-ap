import React, { useState, useEffect, useRef } from 'react';
import { 
  Lock, KeyRound, StickyNote, Calendar as CalendarIcon, 
  HelpCircle, Settings, LogOut, Plus, Search, 
  Eye, EyeOff, Trash2, Edit2, Upload, Paperclip, X,
  Bot, ChevronRight, User, ShieldCheck, FileText, Image as ImageIcon
} from 'lucide-react';
import { Button, Input, TextArea, Card, Modal } from './components/ui';
import { AppView, UserProfile, PasswordItem, NoteItem, CalendarEvent, ChatMessage } from './types';
import { sendMessageToGemini } from './services/geminiService';

// --- CONSTANTS & HELPERS ---

const AVATARS = [
  { id: 0, icon: <User className="w-8 h-8 text-indigo-500" />, bg: "bg-indigo-100", name: "Simples" },
  { id: 1, icon: <Bot className="w-8 h-8 text-emerald-500" />, bg: "bg-emerald-100", name: "Robô" },
  { id: 2, icon: <ShieldCheck className="w-8 h-8 text-blue-500" />, bg: "bg-blue-100", name: "Guardião" },
  { id: 3, icon: <KeyRound className="w-8 h-8 text-amber-500" />, bg: "bg-amber-100", name: "Chave" },
  { id: 4, icon: <StickyNote className="w-8 h-8 text-rose-500" />, bg: "bg-rose-100", name: "Criativo" },
];

const getAvatar = (id: number) => AVATARS.find(a => a.id === id) || AVATARS[0];

const INITIAL_PROFILE: UserProfile = {
  username: 'Amigo',
  avatarId: 0,
  masterPassword: '',
  isSetup: false,
};

// --- APP COMPONENT ---

export default function App() {
  // Global State
  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  
  // Data State
  const [passwords, setPasswords] = useState<PasswordItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);

  // Load Data on Mount
  useEffect(() => {
    const loadedProfile = localStorage.getItem('cozy_profile');
    const loadedPasswords = localStorage.getItem('cozy_passwords');
    const loadedNotes = localStorage.getItem('cozy_notes');
    const loadedEvents = localStorage.getItem('cozy_events');

    if (loadedProfile) setProfile(JSON.parse(loadedProfile));
    if (loadedPasswords) setPasswords(JSON.parse(loadedPasswords));
    if (loadedNotes) setNotes(JSON.parse(loadedNotes));
    if (loadedEvents) setEvents(JSON.parse(loadedEvents));
  }, []);

  // Save Data on Change
  useEffect(() => localStorage.setItem('cozy_profile', JSON.stringify(profile)), [profile]);
  useEffect(() => localStorage.setItem('cozy_passwords', JSON.stringify(passwords)), [passwords]);
  useEffect(() => localStorage.setItem('cozy_notes', JSON.stringify(notes)), [notes]);
  useEffect(() => localStorage.setItem('cozy_events', JSON.stringify(events)), [events]);

  // Handlers
  const handleLogin = (pwd: string) => {
    if (pwd === profile.masterPassword) {
      setIsAuthenticated(true);
    } else {
      alert("Senha incorreta. Tente novamente com calma.");
    }
  };

  const handleSetup = (username: string, pwd: string, avatarId: number) => {
    setProfile({
      username,
      masterPassword: pwd,
      avatarId,
      isSetup: true
    });
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentView(AppView.DASHBOARD);
  };

  // Render Logic
  if (!profile.isSetup) {
    return <SetupScreen onSetup={handleSetup} />;
  }

  if (!isAuthenticated) {
    return <LoginScreen avatarId={profile.avatarId} username={profile.username} onLogin={handleLogin} />;
  }

  return (
    <div className="flex min-h-screen bg-cozy-bg text-cozy-text overflow-hidden">
      <Sidebar currentView={currentView} onChangeView={setCurrentView} onLogout={handleLogout} />
      <main className="flex-1 overflow-y-auto h-screen p-4 md:p-8 relative">
        <div className="max-w-5xl mx-auto pb-20 md:pb-0">
          {currentView === AppView.DASHBOARD && (
            <Dashboard 
              username={profile.username} 
              passwords={passwords} 
              notes={notes} 
              events={events}
              onChangeView={setCurrentView}
            />
          )}
          {currentView === AppView.PASSWORDS && (
            <PasswordManager items={passwords} setItems={setPasswords} />
          )}
          {currentView === AppView.NOTES && (
            <NotesManager items={notes} setItems={setNotes} />
          )}
          {currentView === AppView.CALENDAR && (
            <CalendarView events={events} setEvents={setEvents} />
          )}
          {currentView === AppView.HELP && (
            <HelpAI />
          )}
          {currentView === AppView.SETTINGS && (
            <SettingsScreen profile={profile} setProfile={setProfile} />
          )}
        </div>
      </main>
    </div>
  );
}

// --- AUTH SCREENS ---

const SetupScreen = ({ onSetup }: { onSetup: (name: string, pwd: string, av: number) => void }) => {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [pwd, setPwd] = useState('');
  const [avatar, setAvatar] = useState(0);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-orange-50">
      <Card className="w-full max-w-md p-8 animate-in fade-in zoom-in duration-500">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-cozy-primary mb-2">Bem-vindo(a)!</h1>
          <p className="text-gray-500">Vamos preparar seu cofre pessoal rapidinho.</p>
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <Input label="Como você quer ser chamado?" placeholder="Seu nome" value={name} onChange={e => setName(e.target.value)} />
            <Button className="w-full mt-4" disabled={!name} onClick={() => setStep(2)}>Continuar <ChevronRight /></Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <label className="text-sm font-bold text-gray-600 block mb-2">Escolha um ícone para você:</label>
            <div className="flex justify-center gap-3">
              {AVATARS.map((a) => (
                <button 
                  key={a.id}
                  onClick={() => setAvatar(a.id)}
                  className={`p-3 rounded-2xl transition-all ${avatar === a.id ? 'ring-4 ring-cozy-primary ring-opacity-30 scale-110' : 'hover:bg-gray-100'} ${a.bg}`}
                >
                  {a.icon}
                </button>
              ))}
            </div>
            <Button className="w-full mt-4" onClick={() => setStep(3)}>Ficou Lindo! Continuar <ChevronRight /></Button>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="bg-yellow-50 p-4 rounded-xl text-amber-800 text-sm mb-4">
              <p>⚠️ Importante: Crie uma senha que você lembre. Se perder ela, não tem como recuperar.</p>
            </div>
            <Input label="Crie sua Senha Mestra" type="password" placeholder="******" value={pwd} onChange={e => setPwd(e.target.value)} />
            <Button className="w-full mt-4" disabled={pwd.length < 3} onClick={() => onSetup(name, pwd, avatar)}>Finalizar e Entrar</Button>
          </div>
        )}
      </Card>
    </div>
  );
};

const LoginScreen = ({ avatarId, username, onLogin }: { avatarId: number, username: string, onLogin: (p: string) => void }) => {
  const [pwd, setPwd] = useState('');
  const userAvatar = getAvatar(avatarId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(pwd);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-orange-50">
      <Card className="w-full max-w-sm p-8 text-center animate-in fade-in slide-in-from-bottom-8 duration-500">
        <div className={`mx-auto w-24 h-24 flex items-center justify-center rounded-full mb-4 ${userAvatar.bg}`}>
          {React.cloneElement(userAvatar.icon as React.ReactElement, { className: "w-12 h-12" })}
        </div>
        <h2 className="text-2xl font-bold text-gray-800 mb-1">Olá, {username}</h2>
        <p className="text-gray-500 mb-6">Que bom te ver de novo!</p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input 
            type="password" 
            placeholder="Sua senha mestra" 
            value={pwd} 
            onChange={e => setPwd(e.target.value)}
            autoFocus
          />
          <Button type="submit" className="w-full">Abrir meu Cofre</Button>
        </form>
      </Card>
    </div>
  );
};

// --- SIDEBAR ---

const Sidebar = ({ currentView, onChangeView, onLogout }: { currentView: AppView, onChangeView: (v: AppView) => void, onLogout: () => void }) => {
  const menuItems = [
    { id: AppView.DASHBOARD, label: "Início", icon: <KeyRound /> },
    { id: AppView.PASSWORDS, label: "Senhas", icon: <Lock /> },
    { id: AppView.NOTES, label: "Caderno", icon: <StickyNote /> },
    { id: AppView.CALENDAR, label: "Calendário", icon: <CalendarIcon /> },
    { id: AppView.HELP, label: "Ajuda & IA", icon: <Bot className="text-emerald-500" /> },
    { id: AppView.SETTINGS, label: "Ajustes", icon: <Settings /> },
  ];

  return (
    <>
      {/* Mobile Bottom Nav */}
      <div className="md:hidden fixed bottom-0 left-0 w-full bg-white border-t p-2 flex justify-around z-40">
        {menuItems.slice(0, 5).map(item => (
          <button 
            key={item.id}
            onClick={() => onChangeView(item.id)}
            className={`p-2 rounded-xl flex flex-col items-center gap-1 text-xs ${currentView === item.id ? 'text-cozy-primary font-bold bg-indigo-50' : 'text-gray-400'}`}
          >
            {React.cloneElement(item.icon as React.ReactElement, { className: "w-6 h-6" })}
            {item.id === AppView.HELP && <span className="absolute top-2 right-4 w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>}
          </button>
        ))}
      </div>

      {/* Desktop Sidebar */}
      <div className="hidden md:flex flex-col w-64 bg-white border-r h-screen p-4 shadow-sm z-10">
        <div className="mb-8 px-4 py-2 flex items-center gap-2">
           <div className="w-8 h-8 bg-cozy-primary rounded-lg flex items-center justify-center text-white">
             <Lock className="w-5 h-5" />
           </div>
           <h1 className="text-xl font-bold text-gray-800">Cofre</h1>
        </div>
        
        <nav className="flex-1 space-y-2">
          {menuItems.map(item => (
            <button
              key={item.id}
              onClick={() => onChangeView(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all ${
                currentView === item.id 
                  ? 'bg-cozy-primary text-white shadow-lg shadow-indigo-200' 
                  : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              {item.icon}
              <span className="font-medium">{item.label}</span>
              {item.id === AppView.HELP && <span className="ml-auto bg-emerald-100 text-emerald-700 text-[10px] px-2 py-0.5 rounded-full font-bold">IA</span>}
            </button>
          ))}
        </nav>

        <div className="mt-auto pt-4 border-t">
          <button onClick={onLogout} className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-red-500 hover:bg-red-50 transition-colors">
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Sair com segurança</span>
          </button>
        </div>
      </div>
    </>
  );
};

// --- DASHBOARD ---

const Dashboard = ({ username, passwords, notes, events, onChangeView }: { username: string, passwords: any[], notes: any[], events: any[], onChangeView: (v: AppView) => void }) => {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <header>
        <h2 className="text-3xl font-bold text-gray-800">Bom dia, {username}! ☀️</h2>
        <p className="text-gray-500 mt-1">Aqui está um resumo do seu cofre hoje.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card onClick={() => onChangeView(AppView.PASSWORDS)} className="bg-indigo-50 border-indigo-100 cursor-pointer hover:scale-[1.02] transition-transform">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white rounded-full shadow-sm text-indigo-500"><Lock /></div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{passwords.length}</p>
              <p className="text-sm text-gray-500">Senhas salvas</p>
            </div>
          </div>
        </Card>
        <Card onClick={() => onChangeView(AppView.NOTES)} className="bg-rose-50 border-rose-100 cursor-pointer hover:scale-[1.02] transition-transform">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white rounded-full shadow-sm text-rose-500"><StickyNote /></div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{notes.length}</p>
              <p className="text-sm text-gray-500">Anotações</p>
            </div>
          </div>
        </Card>
        <Card onClick={() => onChangeView(AppView.CALENDAR)} className="bg-amber-50 border-amber-100 cursor-pointer hover:scale-[1.02] transition-transform">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white rounded-full shadow-sm text-amber-500"><CalendarIcon /></div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{events.length}</p>
              <p className="text-sm text-gray-500">Lembretes</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="bg-gradient-to-r from-cozy-primary to-purple-500 rounded-3xl p-6 text-white shadow-xl flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold mb-1">Precisa de ajuda?</h3>
          <p className="opacity-90 text-sm max-w-md">Estou aqui para tirar dúvidas sobre como usar o app ou coisas do dia a dia.</p>
        </div>
        <Button onClick={() => onChangeView(AppView.HELP)} variant="secondary" className="whitespace-nowrap">
          <Bot className="w-5 h-5 text-indigo-600" />
          Falar com IA
        </Button>
      </div>
    </div>
  );
};

// --- PASSWORD MANAGER ---

const PasswordManager = ({ items, setItems }: { items: PasswordItem[], setItems: Function }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PasswordItem | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showPasswordId, setShowPasswordId] = useState<string | null>(null);

  const filtered = items.filter(i => i.title.toLowerCase().includes(searchTerm.toLowerCase()));

  const handleSave = (item: PasswordItem) => {
    if (items.find(i => i.id === item.id)) {
      setItems(items.map(i => i.id === item.id ? item : i));
    } else {
      setItems([...items, item]);
    }
    setIsModalOpen(false);
    setEditingItem(null);
  };

  const handleDelete = (id: string) => {
    if (confirm("Tem certeza que quer apagar essa senha?")) {
      setItems(items.filter(i => i.id !== id));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Minhas Senhas</h2>
          <p className="text-gray-500">Tudo guardado com segurança.</p>
        </div>
        <Button onClick={() => { setEditingItem(null); setIsModalOpen(true); }}><Plus /> Nova Senha</Button>
      </div>

      <Input 
        placeholder="Buscar login..." 
        icon={<Search />} 
        value={searchTerm} 
        onChange={e => setSearchTerm(e.target.value)} 
      />

      <div className="grid gap-4">
        {filtered.map(item => (
          <Card key={item.id} className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shadow-sm ${item.color || 'bg-gray-100'}`}>
                {item.title.charAt(0).toUpperCase()}
              </div>
              <div>
                <h3 className="font-bold text-lg">{item.title}</h3>
                <p className="text-sm text-gray-500">{item.username}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="flex-1 md:flex-none relative bg-gray-50 px-3 py-2 rounded-lg border border-gray-200">
                <code className="text-sm mr-8 block">
                  {showPasswordId === item.id ? item.password : '••••••••'}
                </code>
                <button 
                  onClick={() => setShowPasswordId(showPasswordId === item.id ? null : item.id)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-cozy-primary"
                >
                  {showPasswordId === item.id ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <button onClick={() => { setEditingItem(item); setIsModalOpen(true); }} className="p-2 text-gray-400 hover:bg-gray-100 rounded-full"><Edit2 size={18} /></button>
              <button onClick={() => handleDelete(item.id)} className="p-2 text-red-400 hover:bg-red-50 rounded-full"><Trash2 size={18} /></button>
            </div>
          </Card>
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-10 text-gray-400">Nenhuma senha encontrada. Que tal adicionar uma?</div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingItem ? "Editar Senha" : "Nova Senha"}>
        <PasswordForm 
          initialData={editingItem} 
          onSave={handleSave} 
          onCancel={() => setIsModalOpen(false)} 
        />
      </Modal>
    </div>
  );
};

const PasswordForm = ({ initialData, onSave, onCancel }: any) => {
  const [formData, setFormData] = useState<PasswordItem>(initialData || {
    id: Date.now().toString(),
    title: '',
    username: '',
    password: '',
    category: 'Geral',
    website: '',
    notes: '',
    color: 'bg-indigo-100 text-indigo-600'
  });

  return (
    <div className="space-y-4">
      <Input label="Onde é essa conta? (Ex: Facebook, Banco)" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} autoFocus />
      <Input label="Usuário / E-mail" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} />
      <Input label="Senha" type="text" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
      <Input label="Site (Opcional)" value={formData.website} onChange={e => setFormData({...formData, website: e.target.value})} />
      <TextArea label="Observações" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} />
      
      <div>
        <label className="text-sm font-bold text-gray-600 ml-1">Cor do ícone</label>
        <div className="flex gap-2 mt-2">
          {[
            'bg-indigo-100 text-indigo-600', 'bg-rose-100 text-rose-600', 
            'bg-emerald-100 text-emerald-600', 'bg-amber-100 text-amber-600',
            'bg-sky-100 text-sky-600'
          ].map(c => (
            <button 
              key={c} 
              type="button"
              className={`w-8 h-8 rounded-full ${c} ${formData.color === c ? 'ring-2 ring-offset-2 ring-gray-400' : ''}`}
              onClick={() => setFormData({...formData, color: c})}
            />
          ))}
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <Button variant="ghost" onClick={onCancel} className="flex-1">Cancelar</Button>
        <Button onClick={() => onSave(formData)} disabled={!formData.title || !formData.password} className="flex-1">Salvar</Button>
      </div>
    </div>
  );
};

// --- NOTES MANAGER ---

const NotesManager = ({ items, setItems }: { items: NoteItem[], setItems: Function }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<NoteItem | null>(null);

  const handleSave = (item: NoteItem) => {
    if (items.find(i => i.id === item.id)) {
      setItems(items.map(i => i.id === item.id ? item : i));
    } else {
      setItems([...items, item]);
    }
    setIsModalOpen(false);
    setEditingItem(null);
  };

  const handleDelete = (id: string) => setItems(items.filter(i => i.id !== id));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Caderno</h2>
          <p className="text-gray-500">Notas e documentos importantes.</p>
        </div>
        <Button onClick={() => { setEditingItem(null); setIsModalOpen(true); }}><Plus /> Criar Nota</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map(item => (
          <Card key={item.id} className="relative group hover:shadow-lg transition-all border-l-4 border-l-yellow-400">
            <h3 className="font-bold text-lg mb-2">{item.title}</h3>
            <p className="text-gray-600 text-sm line-clamp-3 whitespace-pre-line">{item.content}</p>
            {item.attachments.length > 0 && (
              <div className="mt-4 flex gap-2">
                {item.attachments.map((att, idx) => (
                  <div key={idx} className="bg-gray-100 px-2 py-1 rounded text-xs flex items-center gap-1">
                    {att.type.startsWith('image') ? <ImageIcon size={12}/> : <Paperclip size={12}/>}
                    <span className="max-w-[100px] truncate">{att.name}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={() => { setEditingItem(item); setIsModalOpen(true); }} className="p-1.5 bg-white rounded-full shadow hover:bg-gray-50"><Edit2 size={14}/></button>
              <button onClick={() => handleDelete(item.id)} className="p-1.5 bg-white rounded-full shadow hover:bg-red-50 text-red-500"><Trash2 size={14}/></button>
            </div>
          </Card>
        ))}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingItem ? "Editar Nota" : "Nova Nota"}>
        <NoteForm initialData={editingItem} onSave={handleSave} onCancel={() => setIsModalOpen(false)} />
      </Modal>
    </div>
  );
};

const NoteForm = ({ initialData, onSave, onCancel }: any) => {
  const [formData, setFormData] = useState<NoteItem>(initialData || {
    id: Date.now().toString(),
    title: '',
    content: '',
    attachments: [],
    createdAt: Date.now(),
    category: 'Geral'
  });

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          attachments: [...prev.attachments, {
            name: file.name,
            type: file.type,
            data: reader.result as string
          }]
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-4">
      <Input label="Título" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} autoFocus />
      <TextArea label="Escreva aqui..." rows={6} value={formData.content} onChange={e => setFormData({...formData, content: e.target.value})} />
      
      <div>
        <label className="text-sm font-bold text-gray-600 block mb-2">Anexos</label>
        <div className="flex items-center gap-2">
          <label className="cursor-pointer flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl text-sm font-medium transition-colors">
            <Upload size={16} /> Adicionar Foto/Arquivo
            <input type="file" className="hidden" onChange={handleFile} accept="image/*,.pdf" />
          </label>
        </div>
        <div className="mt-3 space-y-2">
          {formData.attachments.map((att, idx) => (
            <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg border">
              <div className="flex items-center gap-2 overflow-hidden">
                {att.type.startsWith('image') && <img src={att.data} alt="thumb" className="w-8 h-8 object-cover rounded" />}
                <span className="text-xs truncate">{att.name}</span>
              </div>
              <button 
                onClick={() => setFormData({...formData, attachments: formData.attachments.filter((_, i) => i !== idx)})}
                className="text-red-400 hover:text-red-600"
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <Button variant="ghost" onClick={onCancel} className="flex-1">Cancelar</Button>
        <Button onClick={() => onSave(formData)} disabled={!formData.title} className="flex-1">Salvar Nota</Button>
      </div>
    </div>
  );
};

// --- CALENDAR VIEW ---

const CalendarView = ({ events, setEvents }: { events: CalendarEvent[], setEvents: Function }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [newEventText, setNewEventText] = useState('');
  const [selectedDateStr, setSelectedDateStr] = useState('');

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();

  const getEventsForDay = (day: number) => {
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return events.filter(e => e.date === dateStr);
  };

  const handleAddEvent = () => {
    if (!newEventText || !selectedDateStr) return;
    const newEvent: CalendarEvent = {
      id: Date.now().toString(),
      title: newEventText,
      date: selectedDateStr,
      type: 'reminder'
    };
    setEvents([...events, newEvent]);
    setNewEventText('');
    setSelectedDateStr('');
  };

  const deleteEvent = (id: string) => setEvents(events.filter(e => e.id !== id));

  return (
    <div className="space-y-6">
       <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Calendário</h2>
          <p className="text-gray-500">Lembretes de contas e datas.</p>
        </div>
      </div>

      <Card className="p-6">
        <div className="flex justify-between items-center mb-6">
          <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))} className="p-2 hover:bg-gray-100 rounded-full">←</button>
          <h3 className="text-xl font-bold capitalize">
            {currentDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
          </h3>
          <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))} className="p-2 hover:bg-gray-100 rounded-full">→</button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center mb-2">
          {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(d => <div key={d} className="text-xs font-bold text-gray-400 py-2">{d}</div>)}
        </div>
        
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: firstDayOfMonth }).map((_, i) => <div key={`empty-${i}`} />)}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const dayEvents = getEventsForDay(day);
            const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isToday = new Date().toDateString() === new Date(currentDate.getFullYear(), currentDate.getMonth(), day).toDateString();

            return (
              <div 
                key={day} 
                onClick={() => setSelectedDateStr(dateStr)}
                className={`min-h-[80px] border rounded-xl p-1 cursor-pointer transition-colors relative
                  ${selectedDateStr === dateStr ? 'ring-2 ring-cozy-primary bg-indigo-50' : 'hover:bg-gray-50'}
                  ${isToday ? 'bg-amber-50 border-amber-200' : 'bg-white'}
                `}
              >
                <span className={`text-sm font-bold block mb-1 ${isToday ? 'text-amber-600' : 'text-gray-700'}`}>{day}</span>
                <div className="space-y-1">
                  {dayEvents.map(ev => (
                    <div key={ev.id} className="text-[10px] bg-cozy-primary/10 text-cozy-primary px-1 rounded truncate">
                      {ev.title}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {selectedDateStr && (
        <Card className="animate-in slide-in-from-top-4">
           <h4 className="font-bold text-gray-700 mb-3">Lembretes para {new Date(selectedDateStr).toLocaleDateString('pt-BR')}</h4>
           <div className="flex gap-2 mb-4">
             <Input 
               placeholder="Ex: Pagar conta de luz" 
               value={newEventText} 
               onChange={e => setNewEventText(e.target.value)} 
             />
             <Button onClick={handleAddEvent}>Adicionar</Button>
           </div>
           <div className="space-y-2">
             {events.filter(e => e.date === selectedDateStr).map(e => (
               <div key={e.id} className="flex justify-between items-center bg-gray-50 p-3 rounded-xl">
                 <span>{e.title}</span>
                 <button onClick={() => deleteEvent(e.id)} className="text-red-400 hover:text-red-600"><X size={16}/></button>
               </div>
             ))}
           </div>
        </Card>
      )}
    </div>
  );
};

// --- SETTINGS ---

const SettingsScreen = ({ profile, setProfile }: { profile: UserProfile, setProfile: Function }) => {
  const [isEditingPwd, setIsEditingPwd] = useState(false);
  const [newPwd, setNewPwd] = useState('');

  const changeAvatar = (id: number) => setProfile({...profile, avatarId: id});
  const savePassword = () => {
    if (newPwd.length < 3) return alert("Senha muito curta");
    setProfile({...profile, masterPassword: newPwd});
    setIsEditingPwd(false);
    setNewPwd('');
    alert("Senha alterada com sucesso!");
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Ajustes</h2>
        <p className="text-gray-500">Deixe o cofre com a sua cara.</p>
      </div>

      <Card>
        <h3 className="font-bold text-lg mb-4">Seu Ícone</h3>
        <div className="flex flex-wrap gap-4">
          {AVATARS.map((a) => (
            <button 
              key={a.id}
              onClick={() => changeAvatar(a.id)}
              className={`p-4 rounded-2xl flex flex-col items-center gap-2 transition-all ${profile.avatarId === a.id ? 'ring-4 ring-cozy-primary ring-opacity-30 bg-gray-50' : 'hover:bg-gray-50 border border-transparent'}`}
            >
              <div className={`p-2 rounded-xl ${a.bg}`}>{a.icon}</div>
              <span className="text-xs font-medium">{a.name}</span>
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <h3 className="font-bold text-lg mb-4">Segurança</h3>
        {!isEditingPwd ? (
          <Button variant="secondary" onClick={() => setIsEditingPwd(true)}>Alterar Senha Mestra</Button>
        ) : (
          <div className="space-y-4 max-w-sm">
            <Input label="Nova Senha" type="password" value={newPwd} onChange={e => setNewPwd(e.target.value)} />
            <div className="flex gap-2">
              <Button onClick={savePassword}>Confirmar</Button>
              <Button variant="ghost" onClick={() => setIsEditingPwd(false)}>Cancelar</Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

// --- HELP / AI ---

const HelpAI = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: 'Olá! Sou seu assistente virtual. Como posso te ajudar hoje? 😊' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userMsg: ChatMessage = { role: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    const aiResponseText = await sendMessageToGemini(input);
    
    const aiMsg: ChatMessage = { role: 'model', text: aiResponseText };
    setMessages(prev => [...prev, aiMsg]);
    setIsLoading(false);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      <div className="mb-4">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Bot className="text-emerald-500" /> Ajuda Inteligente
        </h2>
        <p className="text-gray-500">Converse comigo para tirar dúvidas.</p>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden p-0 bg-gray-50/50">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div 
                className={`max-w-[80%] p-4 rounded-2xl shadow-sm text-sm leading-relaxed whitespace-pre-wrap
                  ${m.role === 'user' 
                    ? 'bg-cozy-primary text-white rounded-br-none' 
                    : 'bg-white text-gray-700 rounded-bl-none border border-gray-100'
                  }`}
              >
                {m.text}
              </div>
            </div>
          ))}
          {isLoading && (
             <div className="flex justify-start">
               <div className="bg-white p-4 rounded-2xl rounded-bl-none shadow-sm border border-gray-100 flex gap-1">
                 <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                 <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100"></span>
                 <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200"></span>
               </div>
             </div>
          )}
          <div ref={scrollRef} />
        </div>
        <div className="p-4 bg-white border-t flex gap-2">
          <Input 
            value={input} 
            onChange={e => setInput(e.target.value)} 
            placeholder="Digite sua dúvida aqui..." 
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            disabled={isLoading}
            className="border-gray-200"
          />
          <Button onClick={handleSend} disabled={isLoading || !input.trim()}>
             Enviar
          </Button>
        </div>
      </Card>
    </div>
  );
};
