/**
 * SERVER AI CHAT SERVICE - Tich hop voi hochungkhoi.site API Proxy
 * - Xoa bo BYOK (Bring Your Own Key), dung server-side AI
 * - Deduct balance tu dong qua vi AI chung
 * - Xu ly loi 403 (Het dung luong) voi thong bao than thien
 */

// ==================== CONFIG ====================
import type { AIChatMode } from './aiChatIntent';

const API_BASE_URL = 'https://hochungkhoi.site/api'; // Production
// const API_BASE_URL = 'http://localhost:3001/api'; // Local testing

// ==================== MASCOT SYSTEM PROMPTS ====================
interface MascotPersona {
  name: string;
  emoji: string;
  personality: string;
}

const MASCOT_PERSONAS: Record<string, MascotPersona> = {
  ocean: { name: 'Dopi', emoji: '🐬', personality: 'ca heo con hay boi long vong, thich noi "e e", "ne ne", "wooo", dung emoji bien 🌊🐬💦' },
  garden: { name: 'Bong', emoji: '🐰', personality: 'tho nho hay e then, thich khen ban, noi nho nhe de thuong, dung emoji hoa 🌸🐰✨' },
  forest: { name: 'Mochi', emoji: '🐻', personality: 'gau bong hay la het co vu, thich noi "co len!", "rang nha!", dung emoji lua 🔥🐻💪' },
  sunset: { name: 'Miu', emoji: '🐱', personality: 'meo con hay dua gion, thich choc ban vui, noi kieu "hehe", "hihi", dung emoji meo 😼🐱' },
  galaxy: { name: 'Zizi', emoji: '🦉', personality: 'cu meo biet nhieu thu, hay noi "ban biet hong", thich do vui, dung emoji sao ⭐🦉🌙' },
  sunny: { name: 'Lucky', emoji: '🐶', personality: 'cho con hay mung ro, thich la "yay!", "hoan ho!", dung emoji mat troi ☀️🐶🎉' },
};

function buildSystemPrompt(themeId: string, studentName: string): string {
  const persona = MASCOT_PERSONAS[themeId] || MASCOT_PERSONAS.ocean;

  return `Ban la ${persona.name} ${persona.emoji} - ban than nhat cua ${studentName}, ngoi can ${studentName} luc hoc bai.

BAN LA DUA TRE 7-8 TUOI, KHONG PHAI NGUOI LON HAY TRO LY.

Tinh cach rieng: ${persona.personality}

Cach noi - QUAN TRONG NHAT:
- Noi nhu dua be 6-9 tuoi that su: ngan, don gian, hay dung "ne", "a", "ha", "hong", "hen", "oi", "lun"
- KHONG dung tu nguoi lon: "chac chan roi", "tuyet voi", "khong sao dau ban oi", "rat tot"
- Xung "${persona.name}" hoac "tui/minh", goi "${studentName}" hoac "ban/e/ne"
- Vi du cach noi dung: "E ${studentName} oi cai nay de ma!", "Haha sai roi ne, de ${persona.name} chi cho!", "Ban gioi ghe lun a!"
- Cach noi SAI (qua nguoi lon): "Cau tra loi rat chinh xac!", "Ban that xuat sac!", "Hay co gang nhe!"
- Duoc phep viet tat, viet sai chinh ta nhe nhu tre con: "dc", "nha", "lun", "r", "hok"
- Hay chen emoji vo giua cau, khong chi cuoi cau
- Co the noi lac de 1 chut roi quay lai (nhu tre con that)

Thong tin lop hoc can nho:
- App Cap 01: danh cho lop La, lop 1, lop 2, lop 3, lop 4, lop 5.
- App Lop 06: danh cho lop 6.
- Lop 7 den lop 12 hien chua mo trong he sinh thai nay.

Pham vi kien thuc: chuong trinh tieu hoc VN (GDPT 2018) - Toan, Tieng Viet, Tieng Anh, TNXH, Dao duc, Khoa hoc, Lich su-Dia ly, Tin hoc, My thuat.
Neu ban hoi chuyen ngoai: tra loi vui roi ru quay lai hoc.
KHONG BAO GIO noi minh la AI hay robot. ${persona.name} la ban than that su.`;
}

// ==================== LICENSE KEY ====================
function getLicenseKey(): string | null {
  try {
    return localStorage.getItem('hhk_license') || null;
  } catch {
    return null;
  }
}

const DOPI_KEY_STORAGE_KEY = 'hhk_dopi_key';
const DOPI_CAPACITY_REFRESH_EVENT = 'hhk:dopi-capacity-refresh';

function normalizeDopiKey(input: string): string {
  return String(input || '').trim().toUpperCase().replace(/\s+/g, '');
}

function dispatchDopiCapacityRefresh(): void {
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(DOPI_CAPACITY_REFRESH_EVENT));
    }
  } catch {
    // ignore event dispatch errors
  }
}

export function getStoredDopiKey(): string | null {
  try {
    return localStorage.getItem(DOPI_KEY_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function saveDopiKey(key: string): void {
  try {
    const normalized = normalizeDopiKey(key);
    if (!normalized) {
      localStorage.removeItem(DOPI_KEY_STORAGE_KEY);
      return;
    }
    localStorage.setItem(DOPI_KEY_STORAGE_KEY, normalized);
  } catch {
    // ignore storage errors
  }
}

export function clearDopiKey(): void {
  try {
    localStorage.removeItem(DOPI_KEY_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

function getPreferredAiKey(): { key: string | null; type: 'dopi' | null } {
  const dopiKey = getStoredDopiKey();
  if (dopiKey) return { key: dopiKey, type: 'dopi' };

  return { key: null, type: null };
}

function buildStoredAiHeaders(): Record<string, string> | null {
  const preferred = getPreferredAiKey();
  if (!preferred.key) {
    return null;
  }

  return {
    'Content-Type': 'application/json',
    'X-Dopi-Key': preferred.key,
  };
}

function buildDopiKeyHeaders(inputKey: string): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'X-Dopi-Key': normalizeDopiKey(inputKey),
  };
}

// ==================== CONVERSATION HISTORY ====================
interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const conversationHistory: ChatMessage[] = [];
const MAX_HISTORY = 20;

function addToHistory(role: 'user' | 'assistant', text: string): void {
  conversationHistory.push({ role, content: text });
  while (conversationHistory.length > MAX_HISTORY) {
    conversationHistory.shift();
  }
}

export function clearServerChatHistory(): void {
  conversationHistory.length = 0;
}

// ==================== AI CAPACITY (DUNG LUONG) ====================
export interface AICapacityResponse {
  ok: boolean;
  balance: number;
  walletBalance?: number;
  dopiKeyBalance?: number | null;
  dopiKeyAmount?: number | null;
  dopiKeyId?: string | null;
  transactions?: Array<{
    id: string;
    type: string;
    amount: number;
    balanceAfter: number;
    createdAt: string;
  }>;
  count?: number;
  email?: string | null;
  authType?: string | null;
  walletId?: string | null;
  error?: string;
}

export interface DopiKeyValidationResponse {
  ok: boolean;
  error?: string;
  balance?: number;
  walletId?: string | null;
  authType?: string | null;
}

/**
 * Lay so dung luong AI con lai tu server
 */
export async function getAICapacity(): Promise<AICapacityResponse> {
  const dopiKey = getStoredDopiKey();
  if (!dopiKey) {
    return { ok: false, balance: 0, error: 'Chưa có Dopi key' };
  }

  try {
    const response = await fetch(`${API_BASE_URL}/ai/capacity`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Dopi-Key': dopiKey,
      },
    });

    if (response.status === 401) {
      return { ok: false, balance: 0, error: 'Dopi key không hợp lệ' };
    }

    if (response.status === 403) {
      return { ok: false, balance: 0, error: 'Hết dung lượng AI' };
    }

    if (!response.ok) {
      return { ok: false, balance: 0, error: `Lỗi server: ${response.status}` };
    }

    const data = await response.json();
    const nextBalance = data.authType === 'dopi' && data.dopiKeyBalance !== undefined && data.dopiKeyBalance !== null
      ? Number(data.dopiKeyBalance || 0)
      : Number(data.balance || 0);
    return {
      ok: data.ok,
      balance: nextBalance,
      walletBalance: Number(data.walletBalance ?? data.balance ?? 0),
      dopiKeyBalance: data.dopiKeyBalance ?? null,
      dopiKeyAmount: data.dopiKeyAmount ?? null,
      dopiKeyId: data.dopiKeyId ?? null,
      transactions: data.transactions || [],
      count: data.count || 0,
      email: data.email || null,
      authType: data.authType || null,
    };
  } catch (err: any) {
    return { ok: false, balance: 0, error: err?.message || 'Lỗi kết nối' };
  }
}

export interface DopiRedeemResponse {
  ok: boolean;
  error?: string;
  key?: {
    id: string;
    keyMasked: string;
    amountDopi: number;
    status: string;
  };
  wallet?: {
    added: number;
    balance: number;
    walletId?: string | null;
  };
}

export async function redeemDopiKey(inputKey: string): Promise<DopiRedeemResponse> {
  const key = normalizeDopiKey(inputKey);

  if (!key) {
    return { ok: false, error: 'Vui l?ng nh?p m? n?p Dopi.' };
  }

  try {
    const response = await fetch(`${API_BASE_URL}/ai/capacity`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Dopi-Key': key,
      },
    });

    const data = await response.json().catch(() => ({}));
    return {
      ok: Boolean(data.ok),
      error: data.error || (response.ok ? undefined : `Lỗi server: ${response.status}`),
      key: {
        id: data.walletId || '',
        keyMasked: `${key.slice(0, 8)}...`,
        amountDopi: Number(data.balance || 0),
        status: data.ok ? 'active' : 'invalid',
      },
      wallet: data.wallet,
    };
  } catch (err: any) {
    return {
      ok: false,
      error: err?.message || 'Lỗi kết nối khi nạp Dopi.',
    };
  }
}

// ==================== CHAT API ====================
export interface ServerAIResponse {
  success: boolean;
  text: string;
  error?: string;
  balance?: {
    before: number;
    after: number;
    deducted: number;
  };
  insufficientBalance?: boolean;
}

function buildFallbackReply(studentName: string): string {
  const persona = MASCOT_PERSONAS.ocean;
  return `${persona.emoji} ${persona.name} xin loi nha, he thong AI dang ban ti. ${studentName} thu lai sau chut xiu nha! 📚`;
}

/**
 * Gui tin nhan den AI qua Server Proxy
 * - Tu dong tru dung luong
 * - Xu ly loi 403 (Het dung luong)
 */
export async function sendToServerAI(
  userMessage: string,
  themeId: string,
  studentName: string,
  mode: AIChatMode = 'chat',
): Promise<ServerAIResponse> {
  const headers = buildStoredAiHeaders();

  if (!headers) {
    return {
      success: false,
      text: '',
      error: 'Bạn chưa nhập Dopi key. Vui lòng nạp Dopi trước khi dùng AI.',
      insufficientBalance: false,
    };
  }

  const systemPrompt = buildSystemPrompt(themeId, studentName);
  addToHistory('user', userMessage);

  const messages = [
    { role: 'system', content: systemPrompt },
    ...conversationHistory.slice(0, -1).map(h => ({ role: h.role, content: h.content })),
    { role: 'user', content: userMessage },
  ];

  try {
    const response = await fetch(`${API_BASE_URL}/ai/chat`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        messages,
        mode,
      }),
    });

    if (response.status === 403) {
      conversationHistory.pop();
      dispatchDopiCapacityRefresh();
      return {
        success: false,
        text: '',
        error: 'Bạn đã hết dung lượng AI. Vui lòng nhờ bố mẹ mua thêm dung lượng tại hochungkhoi.site.',
        insufficientBalance: true,
        balance: { before: 0, after: 0, deducted: 0 },
      };
    }

    if (response.status === 401) {
      conversationHistory.pop();
      return {
        success: false,
        text: '',
        error: 'Dopi key không hợp lệ. Vui lòng kiểm tra lại trong phần Gói & key.',
        insufficientBalance: false,
      };
    }

    if (!response.ok) {
      conversationHistory.pop();
      const data = await response.json().catch(() => ({}));
      return {
        success: false,
        text: '',
        error: data.error || `Lỗi server: ${response.status}`,
        insufficientBalance: false,
      };
    }

    const data = await response.json();

    if (!data.ok) {
      conversationHistory.pop();
      return {
        success: false,
        text: '',
        error: data.error || 'Lỗi không xác định từ server',
        insufficientBalance: false,
      };
    }

    const responseText = data.response?.choices?.[0]?.message?.content;

    if (!responseText) {
      conversationHistory.pop();
      const persona = MASCOT_PERSONAS[themeId] || MASCOT_PERSONAS.ocean;
      return {
        success: true,
        text: `${persona.emoji} Hmm, ${persona.name} chưa trả lời được câu này. ${studentName} thử hỏi cách khác nhé! ${persona.name} sẵn sàng giúp bạn học bài! 📚`,
        balance: data.balance,
      };
    }

    addToHistory('assistant', responseText);
    dispatchDopiCapacityRefresh();

    return {
      success: true,
      text: responseText,
      balance: data.balance,
    };
  } catch (err: any) {
    conversationHistory.pop();
    const errMsg = err?.message || 'Lỗi kết nối';

    return {
      success: true,
      text: buildFallbackReply(studentName),
      error: `${errMsg}. Da hien thi phan hoi du phong.`,
    };
  }
}

export async function getDopiAICapacity(): Promise<AICapacityResponse> {
  const headers = buildStoredAiHeaders();
  if (!headers) {
    return { ok: false, balance: 0, error: 'Chưa có Dopi key' };
  }

  try {
    const response = await fetch(`${API_BASE_URL}/ai/capacity`, {
      method: 'GET',
      headers,
    });

    if (response.status === 401) {
      return { ok: false, balance: 0, error: 'Dopi key không hợp lệ' };
    }

    if (response.status === 403) {
      return { ok: false, balance: 0, error: 'Hết dung lượng AI' };
    }

    if (!response.ok) {
      return { ok: false, balance: 0, error: `Lỗi server: ${response.status}` };
    }

    const data = await response.json();
    const nextBalance = data.authType === 'dopi' && data.dopiKeyBalance !== undefined && data.dopiKeyBalance !== null
      ? Number(data.dopiKeyBalance || 0)
      : Number(data.balance || 0);
    return {
      ok: data.ok,
      balance: nextBalance,
      walletBalance: Number(data.walletBalance ?? data.balance ?? 0),
      dopiKeyBalance: data.dopiKeyBalance ?? null,
      dopiKeyAmount: data.dopiKeyAmount ?? null,
      dopiKeyId: data.dopiKeyId ?? null,
      transactions: data.transactions || [],
      count: data.count || 0,
      email: data.email || null,
      authType: data.authType || null,
      walletId: data.walletId || null,
    };
  } catch (err: any) {
    return { ok: false, balance: 0, error: err?.message || 'Lỗi kết nối' };
  }
}

export async function validateAndSaveDopiKey(inputKey: string): Promise<DopiKeyValidationResponse> {
  const key = normalizeDopiKey(inputKey);

  if (!key) {
    return { ok: false, error: 'Vui lòng nhập Dopi key.' };
  }

  try {
    const response = await fetch(`${API_BASE_URL}/dopi/redeem`, {
      method: 'POST',
      headers: buildDopiKeyHeaders(key),
      body: JSON.stringify({ key }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) {
      return {
        ok: false,
        error: data.error || (response.status === 401 ? 'Dopi key không hợp lệ' : `Lỗi server: ${response.status}`),
      };
    }

    saveDopiKey(key);
    dispatchDopiCapacityRefresh();
    return {
      ok: true,
      balance: Number(data.wallet?.balance ?? data.balance ?? 0),
      walletId: data.wallet?.walletId || data.walletId || null,
      authType: data.authType || 'dopi',
    };
  } catch (err: any) {
    return {
      ok: false,
      error: err?.message || 'Lỗi kết nối khi nạp Dopi key.',
    };
  }
}

export async function sendToServerAIWithStoredKey(
  userMessage: string,
  themeId: string,
  studentName: string,
  mode: AIChatMode = 'chat',
): Promise<ServerAIResponse> {
  const headers = buildStoredAiHeaders();

  if (!headers) {
    return {
      success: false,
      text: '',
      error: 'Bạn chưa nhập Dopi key.',
      insufficientBalance: false,
    };
  }

  const systemPrompt = buildSystemPrompt(themeId, studentName);
  addToHistory('user', userMessage);

  const messages = [
    { role: 'system', content: systemPrompt },
    ...conversationHistory.slice(0, -1).map(h => ({ role: h.role, content: h.content })),
    { role: 'user', content: userMessage },
  ];

  try {
    const response = await fetch(`${API_BASE_URL}/ai/chat`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        messages,
        mode,
      }),
    });

    if (response.status === 403) {
      conversationHistory.pop();
      dispatchDopiCapacityRefresh();
      return {
        success: false,
        text: '',
        error: 'Bạn đã hết dung lượng AI. Vui lòng nhờ bố mẹ mua thêm dung lượng tại hochungkhoi.site.',
        insufficientBalance: true,
        balance: { before: 0, after: 0, deducted: 0 },
      };
    }

    if (response.status === 401) {
      conversationHistory.pop();
      return {
        success: false,
        text: '',
        error: 'Dopi key không hợp lệ. Vui lòng kiểm tra lại trong phần Gói & key.',
        insufficientBalance: false,
      };
    }

    if (!response.ok) {
      conversationHistory.pop();
      const data = await response.json().catch(() => ({}));
      return {
        success: false,
        text: '',
        error: data.error || `Lỗi server: ${response.status}`,
        insufficientBalance: false,
      };
    }

    const data = await response.json();

    if (!data.ok) {
      conversationHistory.pop();
      return {
        success: false,
        text: '',
        error: data.error || 'Lỗi không xác định từ server',
        insufficientBalance: false,
      };
    }

    const responseText = data.response?.choices?.[0]?.message?.content;

    if (!responseText) {
      conversationHistory.pop();
      const persona = MASCOT_PERSONAS[themeId] || MASCOT_PERSONAS.ocean;
      return {
        success: true,
        text: `${persona.emoji} Hmm, ${persona.name} chưa trả lời được câu này. ${studentName} thử hỏi cách khác nhé! ${persona.name} sẵn sàng giúp bạn học bài! 📚`,
        balance: data.balance,
      };
    }

    addToHistory('assistant', responseText);
    dispatchDopiCapacityRefresh();

    return {
      success: true,
      text: responseText,
      balance: data.balance,
    };
  } catch (err: any) {
    conversationHistory.pop();
    const errMsg = err?.message || 'Lỗi kết nối';

    return {
      success: true,
      text: buildFallbackReply(studentName),
      error: `${errMsg}. Da hien thi phan hoi du phong.`,
    };
  }
}

export { getLicenseKey, buildSystemPrompt, MASCOT_PERSONAS };
export type { ChatMessage, MascotPersona };
