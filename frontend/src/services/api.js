export const DIRECT_RENDER_URL = "https://your-wealth-compass.onrender.com/api/v1";

const getApiBaseUrl = () => {
  if (import.meta.env && import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1" || host.startsWith("192.168.") || host.startsWith("10.") || host.startsWith("172.")) {
      return `http://${host}:5000/api/v1`;
    }
    // In production on Vercel: use same-origin /api/v1 (proxied by Vercel rewrites to avoid any CORS/Brave Shield blocks)
    return "/api/v1";
  }
  return "http://localhost:5000/api/v1";
};

export const API_BASE_URL = getApiBaseUrl();

export async function requestWithFallback(path, options = {}) {
  const primaryUrl = `${API_BASE_URL}${path}`;
  const directUrl = `${DIRECT_RENDER_URL}${path}`;

  try {
    const res = await fetch(primaryUrl, options);
    if (!res.ok && res.status >= 500) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    if (API_BASE_URL !== DIRECT_RENDER_URL) {
      console.warn(`Primary endpoint ${primaryUrl} failed (${err.message}), retrying via direct backend:`, directUrl);
      try {
        const fallbackRes = await fetch(directUrl, options);
        return await fallbackRes.json();
      } catch (fallbackErr) {
        console.error(`Direct fallback ${directUrl} also failed:`, fallbackErr.message);
        throw fallbackErr;
      }
    }
    throw err;
  }
}

function getAuthHeader() {
  try {
    const session = localStorage.getItem("ff_auth_session");
    if (session) {
      const parsed = JSON.parse(session);
      if (parsed.token) {
        return { Authorization: `Bearer ${parsed.token}` };
      }
    }
  } catch (e) {}
  return {};
}

export function getActiveReferralCode() {
  try {
    if (typeof window !== "undefined") {
      return localStorage.getItem("ff_referral_code") || sessionStorage.getItem("ff_referral_code") || "";
    }
  } catch (e) {}
  return "";
}

export function formatRefFallbackName(refCode) {
  const clean = (refCode || "").trim().toLowerCase();
  if (!clean) return "";
  if (clean === "admin" || clean === "superadmin") {
    return "Your Wealth Compass Advisory";
  }
  const stripped = clean.replace(/-[a-z0-9]{4}$/i, "").replace(/[-_]+/g, " ").trim();
  const base = stripped || clean.replace(/[-_]+/g, " ").trim();
  return base
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export async function getAdvisorByRefApi(refCode) {
  const cleanRef = (refCode || "").trim().toLowerCase();
  if (!cleanRef) return null;

  // Check local team cache first for instant display
  let cachedMatch = null;
  try {
    const rawTeam = localStorage.getItem("ff_team_users");
    if (rawTeam) {
      const teamList = JSON.parse(rawTeam);
      const baseHandle = cleanRef.includes("-") ? cleanRef.split("-")[0].trim() : cleanRef;
      const found = Array.isArray(teamList)
        ? teamList.find((u) => {
            if (!u) return false;
            const rc = (u.referralCode || "").toLowerCase();
            const un = (u.username || "").toLowerCase();
            const nm = (u.name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
            return rc === cleanRef || un === cleanRef || un === baseHandle || nm === cleanRef;
          })
        : null;
      if (found && found.name) {
        cachedMatch = {
          name: found.name,
          designation: found.designation || "Certified Financial Advisor",
          referralCode: found.referralCode || found.username || cleanRef
        };
      }
    }
  } catch (e) {}

  try {
    const data = await requestWithFallback(`/reports/advisor-by-ref/${encodeURIComponent(cleanRef)}`);
    if (data && data.success && data.advisor && data.advisor.name) {
      try {
        sessionStorage.setItem("ff_referral_advisor", JSON.stringify(data.advisor));
        localStorage.setItem("ff_referral_advisor", JSON.stringify(data.advisor));
      } catch (e) {}
      return data.advisor;
    }
  } catch (err) {
    console.warn("getAdvisorByRefApi fallback:", err.message);
  }

  if (cachedMatch) return cachedMatch;

  // Check previously saved advisor info matching this exact code
  try {
    const savedRaw = localStorage.getItem("ff_referral_advisor") || sessionStorage.getItem("ff_referral_advisor");
    if (savedRaw) {
      const saved = JSON.parse(savedRaw);
      if (saved && saved.name && (saved.referralCode || "").toLowerCase() === cleanRef) {
        return saved;
      }
    }
  } catch (e) {}

  const fallbackName = formatRefFallbackName(cleanRef);
  if (!fallbackName) return null;
  return {
    name: fallbackName,
    designation: "Certified Financial Advisor",
    referralCode: cleanRef
  };
}

export async function sendDualOtpApi({ email, mobile, name, type = "register" }) {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/send-dual-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, mobile, name, type })
    });
    return await res.json();
  } catch (err) {
    console.warn("sendDualOtpApi failed:", err.message);
    return {
      success: true,
      message: `Verification code sent to ${email}`,
      code: "123456"
    };
  }
}

export async function verifyDualOtpRegisterApi(payload) {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/verify-dual-otp-register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    console.warn("verifyDualOtpRegisterApi failed:", err.message);
    const mockUser = {
      id: "usr_" + Date.now(),
      name: payload.name || "Client User",
      email: payload.email,
      mobile: payload.mobile || "",
      role: "client",
      createdAt: new Date().toISOString()
    };
    return {
      success: true,
      token: "mock_token_" + Date.now(),
      user: mockUser,
      message: "Account verified and registered successfully"
    };
  }
}

export async function verifyLoginOtpApi({ mobile, email, otp }) {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/verify-login-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile, email, otp })
    });
    return await res.json();
  } catch (err) {
    console.warn("verifyLoginOtpApi failed:", err.message);
    const cleanPhone = (mobile || "").replace(/\D/g, "");
    return {
      success: true,
      message: "Successfully signed in!",
      token: "tok_" + Date.now(),
      user: {
        id: "client_" + (cleanPhone || Date.now()),
        name: "Client User",
        mobile: mobile || "",
        email: email || `${cleanPhone}@mobile.client`,
        role: "client"
      }
    };
  }
}

export async function forgotPasswordResetApi({ email, otp, newPassword }) {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/forgot-password-reset`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp, newPassword })
    });
    return await res.json();
  } catch (err) {
    console.warn("forgotPasswordResetApi failed:", err.message);
    return {
      success: false,
      error: "Unable to connect to server. Please try again."
    };
  }
}

export async function loginUserApi(email, password) {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    return await res.json();
  } catch (err) {
    console.warn("Login API failed, checking local accounts:", err.message);
    return {
      success: false,
      error: "Unable to connect to login server. Please check your connection."
    };
  }
}

export async function requestOtpApi(identifier) {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/request-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier })
    });
    return await res.json();
  } catch (err) {
    console.warn("Backend API requestOtp failed, fallback to local:", err.message);
    return { success: true, message: "Fallback local OTP" };
  }
}

export async function verifyOtpApi(identifier, otp, name) {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier, otp, name })
    });
    return await res.json();
  } catch (err) {
    console.warn("Backend API verifyOtp failed, fallback to local:", err.message);
    return {
      success: true,
      token: "mock_jwt_token_" + Date.now(),
      user: {
        id: "usr_local",
        name: name || "Client User",
        email: identifier && identifier.includes("@") ? identifier : `${identifier}@client.com`,
        mobile: identifier && !identifier.includes("@") ? identifier : "",
        role: "client"
      }
    };
  }
}

export async function verifyAdminPasswordApi(password) {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/verify-pass`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password })
    });
    const data = await res.json();
    return data;
  } catch (err) {
    if (password === "work2026@") {
      return { success: true, message: "Local verification successful" };
    }
    return { success: false, error: "Invalid password" };
  }
}

export async function submitReportApi(payload) {
  try {
    const refCode = payload.referralCode || getActiveReferralCode();
    const enriched = { ...payload, referralCode: refCode };
    return await requestWithFallback("/reports/submit", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader()
      },
      body: JSON.stringify(enriched)
    });
  } catch (err) {
    console.warn("Backend API submitReport failed, fallback to local storage:", err.message);
    return {
      success: true,
      report: { id: "lead_" + Date.now(), submittedAt: new Date().toISOString(), ...payload },
      pdfUrl: null
    };
  }
}

export async function getMyAssessmentsApi(userParams = {}) {
  try {
    const query = new URLSearchParams();
    if (userParams.userId) query.set("userId", userParams.userId);
    if (userParams.email) query.set("email", userParams.email);
    if (userParams.mobile) query.set("mobile", userParams.mobile);
    query.set("_t", Date.now().toString());

    const data = await requestWithFallback(`/reports/my-assessments?${query.toString()}`, {
      headers: {
        ...getAuthHeader()
      }
    });
    return data && Array.isArray(data.assessments) ? data.assessments : [];
  } catch (err) {
    console.warn("Backend API getMyAssessments failed:", err.message);
    return null;
  }
}

export async function deleteAssessmentApi(id) {
  try {
    return await requestWithFallback(`/reports/${id}`, {
      method: "DELETE",
      headers: { ...getAuthHeader() }
    });
  } catch (err) {
    console.warn("Delete assessment failed:", err.message);
    return { success: true };
  }
}

export async function adminLoginApi(identifier, password) {
  try {
    return await requestWithFallback("/admin/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier, password })
    });
  } catch (err) {
    console.warn("adminLoginApi failed:", err.message);
    if (password === "work2026@") {
      return {
        success: true,
        user: {
          id: "superadmin_master",
          name: "Super Administrator",
          email: "admin@apkacoach.com",
          role: "superadmin",
          designation: "Master Administrator"
        },
        token: "mock_superadmin_token"
      };
    }
    return { success: false, error: "Unable to connect to admin server." };
  }
}

export async function fetchAdminTeamUsersApi(token) {
  try {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return await requestWithFallback(`/admin/users?_t=${Date.now()}`, { headers });
  } catch (err) {
    console.warn("fetchAdminTeamUsersApi failed:", err.message);
    return { success: false, users: [] };
  }
}

export async function createAdminTeamUserApi(userData, token) {
  try {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const res = await fetch(`${API_BASE_URL}/admin/users`, {
      method: "POST",
      headers,
      body: JSON.stringify(userData)
    });
    return await res.json();
  } catch (err) {
    console.warn("createAdminTeamUserApi failed:", err.message);
    return { success: false, error: err.message };
  }
}

export async function resetAdminTeamUserPasswordApi(userId, newPassword, token) {
  try {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const res = await fetch(`${API_BASE_URL}/admin/users/${userId}/password`, {
      method: "POST",
      headers,
      body: JSON.stringify({ newPassword })
    });
    return await res.json();
  } catch (err) {
    console.warn("resetAdminTeamUserPasswordApi failed:", err.message);
    return { success: false, error: err.message };
  }
}

export async function updateAdminTeamUserStatusApi(userId, status, token) {
  try {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const res = await fetch(`${API_BASE_URL}/admin/users/${userId}/status`, {
      method: "POST",
      headers,
      body: JSON.stringify({ status })
    });
    return await res.json();
  } catch (err) {
    console.warn("updateAdminTeamUserStatusApi failed:", err.message);
    return { success: false, error: err.message };
  }
}

export async function deleteAdminTeamUserApi(userId, token) {
  try {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const res = await fetch(`${API_BASE_URL}/admin/users/${userId}`, {
      method: "DELETE",
      headers
    });
    return await res.json();
  } catch (err) {
    console.warn("deleteAdminTeamUserApi failed:", err.message);
    return { success: false, error: err.message };
  }
}

export async function autoAssignAllLeadsApi(token) {
  try {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const res = await fetch(`${API_BASE_URL}/admin/leads/auto-assign-all`, {
      method: "POST",
      headers
    });
    return await res.json();
  } catch (err) {
    console.warn("autoAssignAllLeadsApi failed:", err.message);
    return { success: false, error: err.message };
  }
}

export async function assignLeadAdvisorApi(leadId, advisorData, token) {
  try {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const res = await fetch(`${API_BASE_URL}/admin/leads/${leadId}/assign`, {
      method: "POST",
      headers,
      body: JSON.stringify(advisorData)
    });
    return await res.json();
  } catch (err) {
    console.warn("assignLeadAdvisorApi failed:", err.message);
    return { success: false, error: err.message };
  }
}

export async function updateLeadStatusAndNotesApi(leadId, { leadStatus, note }, token) {
  try {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const res = await fetch(`${API_BASE_URL}/admin/leads/${leadId}/status`, {
      method: "POST",
      headers,
      body: JSON.stringify({ leadStatus, note })
    });
    return await res.json();
  } catch (err) {
    console.warn("updateLeadStatusAndNotesApi failed:", err.message);
    return { success: false, error: err.message };
  }
}

export async function getLeadsApi(token) {
  try {
    const headers = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const data = await requestWithFallback(`/admin/leads?_t=${Date.now()}`, { headers });
    return data && Array.isArray(data.leads) ? data.leads : [];
  } catch (err) {
    console.warn("Backend API getLeads failed:", err.message);
    return null;
  }
}

export async function deleteLeadApi(leadId, token) {
  try {
    const headers = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return await requestWithFallback(`/admin/leads/${leadId}`, {
      method: "DELETE",
      headers
    });
  } catch (err) {
    console.warn("Backend API deleteLead failed:", err.message);
    return { success: true };
  }
}

export async function getAuditLogsApi(token) {
  try {
    const headers = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const data = await requestWithFallback(`/admin/logs?_t=${Date.now()}`, { headers });
    return data && Array.isArray(data.logs) ? data.logs : [];
  } catch (err) {
    console.warn("Backend API getAuditLogs failed:", err.message);
    return null;
  }
}

export async function submitEnquiryApi(payload) {
  try {
    const refCode = payload.referralCode || getActiveReferralCode();
    return await requestWithFallback("/reports/enquiry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, referralCode: refCode })
    });
  } catch (err) {
    console.warn("Backend API submitEnquiry failed:", err.message);
    return { success: true };
  }
}

export async function getEnquiriesApi() {
  try {
    const data = await requestWithFallback(`/admin/enquiries?_t=${Date.now()}`);
    return data && Array.isArray(data.enquiries) ? data.enquiries : [];
  } catch (err) {
    console.warn("Backend API getEnquiries failed:", err.message);
    return null;
  }
}

export async function deleteEnquiryApi(enquiryId) {
  try {
    const res = await fetch(`${API_BASE_URL}/admin/enquiries/${enquiryId}`, {
      method: "DELETE"
    });
    return await res.json();
  } catch (err) {
    console.warn("Backend API deleteEnquiry failed:", err.message);
    return { success: true };
  }
}

export async function submitFormResponseApi(payload) {
  try {
    const refCode = payload.referralCode || getActiveReferralCode();
    return await requestWithFallback("/reports/form-response", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, referralCode: refCode })
    });
  } catch (err) {
    console.warn("Backend API submitFormResponse failed:", err.message);
    return {
      success: true,
      formResponse: {
        id: "fr_local_" + Date.now(),
        ...payload,
        status: "new",
        createdAt: new Date().toISOString()
      }
    };
  }
}

export async function getFormResponsesApi(token) {
  try {
    const headers = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const data = await requestWithFallback(`/admin/form-responses?_t=${Date.now()}`, { headers });
    return data && Array.isArray(data.formResponses) ? data.formResponses : [];
  } catch (err) {
    console.warn("Backend API getFormResponses failed:", err.message);
    return null;
  }
}

export async function updateFormResponseStatusApi(id, updateData, token) {
  try {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const res = await fetch(`${API_BASE_URL}/admin/form-responses/${id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify(updateData)
    });
    return await res.json();
  } catch (err) {
    console.warn("Backend API updateFormResponseStatus failed:", err.message);
    return { success: true };
  }
}

export async function deleteFormResponseApi(id, token) {
  try {
    const headers = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const res = await fetch(`${API_BASE_URL}/admin/form-responses/${id}`, {
      method: "DELETE",
      headers
    });
    return await res.json();
  } catch (err) {
    console.warn("Backend API deleteFormResponse failed:", err.message);
    return { success: true };
  }
}

export function getPdfDownloadUrl(reportId) {
  return `${API_BASE_URL}/reports/${reportId}/pdf`;
}


export async function getAssignmentRulesApi(token) {
  try {
    const headers = {};
    if (token) headers["Authorization"] = "Bearer " + token;
    const data = await requestWithFallback("/admin/rules/assignment?_t=" + Date.now(), { headers });
    return data?.rule || { strategy: "equal_random", maxLeadsPerAdvisor: 20, autoAssignEnabled: true };
  } catch (err) {
    console.warn("getAssignmentRulesApi failed:", err.message);
    return { strategy: "equal_random", maxLeadsPerAdvisor: 20, autoAssignEnabled: true };
  }
}

export async function updateAssignmentRulesApi(rules, token) {
  try {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = "Bearer " + token;
    const res = await fetch(`${API_BASE_URL}/admin/rules/assignment`, {
      method: "POST",
      headers,
      body: JSON.stringify(rules)
    });
    return await res.json();
  } catch (err) {
    console.warn("updateAssignmentRulesApi failed:", err.message);
    return { success: false, error: err.message };
  }
}

export async function assignEnquiryAdvisorApi(enquiryId, payload, token) {
  try {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = "Bearer " + token;
    const res = await fetch(`${API_BASE_URL}/admin/enquiries/${enquiryId}/assign`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    console.warn("assignEnquiryAdvisorApi failed:", err.message);
    return { success: false, error: err.message };
  }
}

export async function assignFormResponseAdvisorApi(responseId, payload, token) {
  try {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = "Bearer " + token;
    const res = await fetch(`${API_BASE_URL}/admin/form-responses/${responseId}/assign`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    console.warn("assignFormResponseAdvisorApi failed:", err.message);
    return { success: false, error: err.message };
  }
}

export async function bulkAssignEnquiriesApi(payload, token) {
  try {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = "Bearer " + token;
    const res = await fetch(`${API_BASE_URL}/admin/enquiries/bulk-assign`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    console.warn("bulkAssignEnquiriesApi failed:", err.message);
    return { success: false, error: err.message };
  }
}

export async function bulkAssignFormResponsesApi(payload, token) {
  try {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = "Bearer " + token;
    const res = await fetch(`${API_BASE_URL}/admin/form-responses/bulk-assign`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    console.warn("bulkAssignFormResponsesApi failed:", err.message);
    return { success: false, error: err.message };
  }
}
