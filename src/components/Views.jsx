import React, { useState, useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { apiService, isStoredFile, cacheCurrentUser, getCompanyCode } from '../services/api';
import { CONFIG, COMPANY_ADDRESSES, COMPANY_OPTIONS, BILL_TO_OPTIONS, getShipToOptions, getCompanyAddress, getPoSignatory, getAddressBook } from '../config';
import SearchSelect from './SearchSelect';

const UNIT_OPTIONS = ['Pieces', 'Kg', 'Litre', 'Box', 'Meter', 'Nos', 'Feet', 'Length'];
const toOptions = (list) => list.map(v => ({ value: v, label: v }));
// Suppliers can be found by name, contact person, phone or what they supply.
const supplierSearchText = (s) => [s.contactPerson, s.whatsappNumber, s.phoneNumber, s.products].filter(Boolean).join(' ');

// ----------------------------------------------------
// ICON CONSTANTS (Reusable clean SVG vectors)
// ----------------------------------------------------
export const Icons = {
  Home: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 20} height={p?.size || p?.height || 20} fill="none" stroke="currentColor" strokeWidth="2.2" {...p}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>,
  Document: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 20} height={p?.size || p?.height || 20} fill="none" stroke="currentColor" strokeWidth="2.2" {...p}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>,
  Clock: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 20} height={p?.size || p?.height || 20} fill="none" stroke="currentColor" strokeWidth="2.2" {...p}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  Settings: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 20} height={p?.size || p?.height || 20} fill="none" stroke="currentColor" strokeWidth="2.2" {...p}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
  Back: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 24} height={p?.size || p?.height || 24} fill="none" stroke="currentColor" strokeWidth="2.5" {...p}><polyline points="15 18 9 12 15 6"/></svg>,
  ChevronRight: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 20} height={p?.size || p?.height || 20} fill="none" stroke="currentColor" strokeWidth="2.5" {...p}><polyline points="9 18 15 12 9 6"/></svg>,
  Mic: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 18} height={p?.size || p?.height || 18} fill="none" stroke="currentColor" strokeWidth="2.5" {...p}><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>,
  Close: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 24} height={p?.size || p?.height || 24} fill="none" stroke="currentColor" strokeWidth="2.5" {...p}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  Users: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 20} height={p?.size || p?.height || 20} fill="none" stroke="currentColor" strokeWidth="2.2" {...p}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  Bell: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 20} height={p?.size || p?.height || 20} fill="none" stroke="currentColor" strokeWidth="2.2" {...p}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  Warning: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 48} height={p?.size || p?.height || 48} fill="none" stroke="currentColor" strokeWidth="1.5" {...p}><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/></svg>,
  Eye: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 18} height={p?.size || p?.height || 18} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  EyeSlash: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 18} height={p?.size || p?.height || 18} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>,
  WhatsApp: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 18} height={p?.size || p?.height || 18} fill="#25D366" style={{ marginRight: '6px' }} {...p}><path d="M12.012 2c-5.506 0-9.969 4.463-9.969 9.969 0 1.758.459 3.407 1.264 4.849L2.05 21.95l5.289-1.386a9.92 9.92 0 0 0 4.673 1.173c5.507 0 9.97-4.463 9.97-9.97S17.519 2 12.012 2zm0 17.067c-1.482 0-2.929-.398-4.186-1.155l-.3-.178-3.116.817.831-3.039-.196-.312a8.125 8.125 0 0 1-1.246-4.231c0-4.49 3.653-8.143 8.143-8.143 4.49 0 8.143 3.653 8.143 8.143 0 4.49-3.653 8.143-8.143 8.143zm4.463-6.109c-.245-.122-1.45-.714-1.674-.796-.225-.082-.388-.122-.551.122-.164.245-.633.796-.776.959-.143.163-.286.184-.531.061-.245-.122-1.033-.381-1.968-1.216-.728-.65-1.22-1.452-1.363-1.696-.143-.245-.015-.377.108-.499.11-.11.245-.286.368-.429.122-.143.163-.245.245-.408.082-.163.041-.306-.02-.429-.061-.122-.551-1.327-.756-1.817-.199-.48-.4-.413-.551-.421-.143-.007-.306-.007-.47-.007a.903.903 0 0 0-.653.306c-.225.245-.857.837-.857 2.041 0 1.204.877 2.367.999 2.531.122.163 1.726 2.637 4.183 3.698.585.253 1.042.404 1.397.517.587.186 1.122.16 1.545.097.47-.072 1.45-.592 1.654-1.163.204-.571.204-1.061.143-1.163-.061-.102-.225-.163-.47-.286z"/></svg>,
  Edit: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 12} height={p?.size || p?.height || 12} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
  Key: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 12} height={p?.size || p?.height || 12} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>,
  Power: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 12} height={p?.size || p?.height || 12} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>,
  Ban: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 12} height={p?.size || p?.height || 12} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>,
  Check: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 12} height={p?.size || p?.height || 12} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="20 6 9 17 4 12"/></svg>,
  Camera: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 16} height={p?.size || p?.height || 16} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>,
  Upload: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 16} height={p?.size || p?.height || 16} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>,
  Search: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 18} height={p?.size || p?.height || 18} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  Trash: (p) => <svg viewBox="0 0 24 24" width={p?.size || p?.width || 18} height={p?.size || p?.height || 18} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
};

// Largest attachment accepted (the server enforces the same limit).
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

// Phone cameras produce 3-8 MB JPEGs, which made saving an order slow on
// mobile data. Large JPEGs are scaled down before upload; everything else
// (PDF, Word, Excel, PNG, small photos) is read unchanged. Only JPEG is
// re-encoded because the server checks a file's bytes match its extension.
const UPLOAD_PHOTO_MAX_SIDE = 1600;
const UPLOAD_PHOTO_MIN_BYTES = 400 * 1024;
const readFileForUpload = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onerror = () => reject(reader.error || new Error('Could not read the file.'));
  reader.onload = () => {
    const original = reader.result;
    if (file.type !== 'image/jpeg' || file.size < UPLOAD_PHOTO_MIN_BYTES) {
      resolve(original);
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, UPLOAD_PHOTO_MAX_SIDE / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.8);
        resolve(compressed.length < original.length ? compressed : original);
      } catch (err) {
        resolve(original);
      }
    };
    img.onerror = () => resolve(original); // e.g. a format this WebView can't decode
    img.src = original;
  };
  reader.readAsDataURL(file);
});

const looksLikeImage = (value) =>
  typeof value === 'string' && (value.startsWith('data:image') || /\.(png|jpe?g)$/i.test(value));

// <img> for a stored file: inline data URLs render immediately, S3 references are
// exchanged for a short-lived link first.
function StoredImage({ value, ...imgProps }) {
  const [src, setSrc] = useState(isStoredFile(value) ? '' : value);

  useEffect(() => {
    let active = true;
    if (!isStoredFile(value)) {
      setSrc(value);
    } else {
      apiService.resolveFileUrl(value)
        .then((url) => { if (active) setSrc(url); })
        .catch(() => { if (active) setSrc(''); });
    }
    return () => { active = false; };
  }, [value]);

  return src ? <img src={src} {...imgProps} /> : null;
}

// Indian mobile, typed any usual way: 9025279189, +91 90252 79189, 919025279189
// (the stored form) or 09025279189. Must match server/validation.js.
const isValidIndianMobile = (value) =>
  /^(?:\+?91|0)?[6-9]\d{9}$/.test(String(value || '').replace(/[\s\-().]/g, ''));

// Keeps the line breaks a user typed into a multi-line description (only
// Windows/Android CRLF pairs are folded into "\n"); never joins lines.
const normalizeMultiline = (text) => String(text || '').replace(/\r\n?/g, '\n').trim();

// Renders a multi-line description as one block per line, so line breaks
// survive regardless of the surrounding white-space rules (print/PDF too).
function MultilineText({ text, style }) {
  const lines = normalizeMultiline(text).split('\n');
  return (
    <div style={style}>
      {lines.map((line, i) => (
        <div key={i} style={{ minHeight: '1em', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{line}</div>
      ))}
    </div>
  );
}

// "2026-09-30" or "26/09/2026" (or ISO string) -> "26/09/2026". Parsed as a calendar
// date so the day cannot shift with the time zone.
const formatDueDate = (value) => {
  if (!value) return "";
  const str = String(value).trim();
  const dmyMatch = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(str);
  if (dmyMatch) {
    return `${dmyMatch[1].padStart(2, '0')}/${dmyMatch[2].padStart(2, '0')}/${dmyMatch[3]}`;
  }
  const ymdMatch = /^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/.exec(str);
  if (ymdMatch) {
    return `${ymdMatch[3].padStart(2, '0')}/${ymdMatch[2].padStart(2, '0')}/${ymdMatch[1]}`;
  }
  const d = new Date(str);
  return isNaN(d) ? str : d.toLocaleDateString('en-GB');
};

// Helper format date
const formatDate = (isoString) => {
  return new Date(isoString).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
};

// Suppliers that already rejected this order (recorded on every rejection),
// so re-placing a rejected order never defaults back to one of them.
const getRejectedSupplierIds = (r) => {
  const ids = (r?.rejections || []).map(x => x.supplierId).filter(Boolean);
  // Orders rejected before rejection records existed: the assigned supplier
  // of a Rejected order that already had a PO is the one that rejected it.
  if (!r?.rejections?.length && r?.status === "Rejected" && r?.poNumber && r?.supplierId) ids.push(r.supplierId);
  return ids;
};

// Builds the record kept on the order for each rejection. The order itself is
// never duplicated: the same entity moves Rejected -> Requested -> Live.
const buildRejectionRecord = (req, supplier, user, reason) => ({
  supplierId: req.supplierId || "",
  supplierName: supplier?.companyName || req.suggestedSupplier || "",
  poNumber: req.poNumber || "",
  fromStatus: req.status,
  reason,
  rejectedBy: user.name,
  role: user.role,
  timestamp: new Date().toISOString()
});

// Latest rejection of an order: the rejection record when there is one,
// otherwise the most recent "Rejected" history entry (older orders).
const getLatestRejection = (r) => {
  const records = r?.rejections || [];
  if (records.length > 0) {
    const last = records[records.length - 1];
    return { rejectedBy: last.rejectedBy, reason: last.reason, timestamp: last.timestamp, supplierName: last.supplierName };
  }
  const entry = [...(r?.history || [])].reverse().find(h => h.status === "Rejected");
  if (!entry) return null;
  return { rejectedBy: entry.updatedBy, reason: entry.remarks, timestamp: entry.timestamp, supplierName: "" };
};

function RejectionBanner({ req }) {
  const info = getLatestRejection(req);
  if (!info) return null;
  const when = info.timestamp ? new Date(info.timestamp).toLocaleString('en-GB') : new Date(req.date).toLocaleString('en-GB');
  return (
    <div style={{ background: '#fff5f5', borderLeft: '3px solid var(--status-red)', padding: '10px 12px', borderRadius: '4px', fontSize: '13px', textAlign: 'left', marginBottom: '12px', wordBreak: 'break-word' }}>
      <div style={{ fontWeight: '700', color: '#c53030', marginBottom: '4px', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        Rejected By {info.rejectedBy || "Admin"} • {when}
      </div>
      {info.supplierName && (
        <div style={{ color: '#742a2a', fontSize: '12px', fontWeight: '700', marginBottom: '2px' }}>Supplier: {info.supplierName}</div>
      )}
      <div style={{ color: '#742a2a', fontStyle: 'italic', lineHeight: '1.4' }}>
        &ldquo;{info.reason || "No reason specified."}&rdquo;
      </div>
    </div>
  );
}

const getRevertStatus = (r) => {
  if (r.history && r.history.length > 0) {
    for (let i = r.history.length - 1; i >= 0; i--) {
      const h = r.history[i];
      if (h.status && h.status !== "Delayed") {
        return h.status;
      }
    }
  }
  return "No Response";
};

// ----------------------------------------------------
// 1. HOME VIEW COMPONENT
// ----------------------------------------------------
export function HomeView({ state, navigateTo, openModal, closeModal, setModalContent }) {
  const [smartOpen, setSmartOpen] = useState(false);
  const user = state.currentUser;
  const isEmployee = user.role === "Employee";

  // Filter requests: show system requests, excluding any request soft-deleted by this user
  const userRequests = state.requests.filter(r => (!r.deletedByUserIds || !r.deletedByUserIds.includes(user.id)));

  const isOlderThan14Days = (dateStr) => {
    if (!dateStr) return false;
    const date = new Date(dateStr);
    const diffTime = new Date() - date;
    const diffDays = diffTime / (1000 * 60 * 60 * 24);
    return diffDays > 14;
  };

  const pendingCount = userRequests.filter(r => r.status === "Pending" || (r.status === "Rejected" && r.poNumber && r.rejectedFrom !== "RequestedOrders")).length;
  const noResponseCount = userRequests.filter(r => r.status === "No Response").length;
  const acknowledgedCount = userRequests.filter(r => r.status === "Acknowledged").length;
  const bookedCount = userRequests.filter(r => r.status === "Booked").length;
  const receivedCount = userRequests.filter(r => r.status === "Received" && !isOlderThan14Days(r.actualDeliveryDate)).length;
  const delayedCount = userRequests.filter(r => r.status === "Delayed").length;

  const totalLiveCount = noResponseCount + acknowledgedCount + bookedCount + receivedCount + delayedCount;

  const openNotifications = () => {
    const list = state.notifications.filter(n => n.role === "Both" || n.role === user.role);
    setModalContent(
      <div>
        <div style={{ maxHeight: '350px', overflowY: 'auto', margin: '-10px -24px 0 -24px' }}>
          {list.length === 0 ? (
            <p style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>No notifications.</p>
          ) : (
            list.map(n => (
              <div key={n.id} style={{ padding: '12px 24px', borderBottom: '1px solid var(--border-color)', backgroundColor: !n.read ? 'rgba(230,126,53,0.05)' : 'transparent' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px' }}>
                  <b style={{ color: 'var(--primary-orange)' }}>{n.title}</b>
                  <span>{new Date(n.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-main)', whiteSpace: 'pre-line', lineHeight: '1.4' }}>{n.body}</div>
              </div>
            ))
          )}
        </div>
        <button className="btn-dark" style={{ marginTop: '16px', marginBottom: 0, cursor: 'pointer' }} onClick={() => {
          state.clearNotifications();
          closeModal();
        }}>
          Clear All
        </button>
      </div>,
      "Notifications"
    );
    openModal();
    state.markNotificationsRead();
  };

  const hasUnread = state.notifications.some(n => !n.read && (n.role === "Both" || n.role === user.role));

  // Requested Orders and Live Orders share one card shape (fixed height,
  // padding and title style) so the dashboard reads as two equal tiles.
  const dashboardCardStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
    cursor: 'pointer',
    padding: '0 20px',
    background: '#ffffff',
    border: 'none',
    borderRadius: '16px',
    marginBottom: '28px',
    width: '100%',
    height: '88px',
    boxSizing: 'border-box',
    boxShadow: 'var(--shadow-sm)'
  };
  const dashboardCardTitleStyle = { fontSize: 'clamp(17px, 5vw, 20px)', fontWeight: '800', color: 'var(--text-main)', whiteSpace: 'nowrap' };
  const liveBadgeStyle = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: '40px', height: '40px', borderRadius: '8px', fontSize: '16px', fontWeight: '800', padding: '0 8px', boxSizing: 'border-box', color: '#ffffff' };

  return (
    <div>
      {/* Dashboard Header with Mill Mate Logo */}
      <header 
        className="app-header home-header" 
        style={{ 
          height: 'auto', 
          minHeight: '60px', 
          paddingTop: 'max(32px, calc(env(safe-area-inset-top, 0px) + 24px))', 
          paddingBottom: '8px', 
          marginBottom: '36px', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center' 
        }}
      >
        <div className="header-left" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
          <img 
            src="/millmate-logo.png" 
            alt="Mill Mate" 
            style={{ height: '56px', maxWidth: '260px', objectFit: 'contain', display: 'block' }}
          />
        </div>
        <div className="header-right" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button className="bell-btn" onClick={openNotifications} style={{ cursor: 'pointer', border: 'none', background: 'none', color: '#000000' }}>
            {hasUnread && <span className="bell-badge"></span>}
            <Icons.Bell style={{ color: '#000000' }} />
          </button>
          <button className="avatar-btn" onClick={() => navigateTo('#settings')} style={{ cursor: 'pointer', border: 'none', background: 'none', padding: 0 }}>
            <UserAvatar user={user} size={40} />
          </button>
        </div>
      </header>

      {/* 1. Requested Orders Card */}
      <div
        className="stat-card"
        onClick={() => navigateTo('#requested-orders')}
        style={dashboardCardStyle}
      >
        <div style={dashboardCardTitleStyle}>Requested orders</div>
        <div style={{ fontSize: '28px', fontWeight: '800', color: 'var(--text-main)', lineHeight: '32px' }}>{pendingCount}</div>
      </div>

      {/* 2. Live Orders Card */}
      <div
        className="stat-card"
        onClick={() => navigateTo('#live-orders')}
        style={dashboardCardStyle}
      >
        <div style={dashboardCardTitleStyle}>Live Orders</div>
        {/* Always exactly three badges: red = No Response, orange = Acknowledged, blue = Booked */}
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', justifyContent: 'flex-end', flexShrink: 0 }}>
          <span style={{ ...liveBadgeStyle, background: '#FF0000' }} title="No Response">{noResponseCount}</span>
          <span style={{ ...liveBadgeStyle, background: '#F28C28' }} title="Acknowledged">{acknowledgedCount}</span>
          <span style={{ ...liveBadgeStyle, background: '#2563EB' }} title="Booked">{bookedCount}</span>
        </div>
      </div>

      {/* 3. Create Request Button */}
      <button 
        className="btn-dark" 
        onClick={() => navigateTo('#create-request')} 
        style={{ 
          width: '100%', 
          height: '56px', 
          borderRadius: '16px', 
          backgroundColor: '#232120', 
          color: '#ffffff', 
          fontSize: '18px', 
          fontWeight: '700', 
          border: 'none', 
          cursor: 'pointer', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          margin: '56px 0', 
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
          transition: 'all 0.2s'
        }}
      >
        Create Request
      </button>

      {/* 4. Smart View Card */}
      <div className={`smart-view-container ${smartOpen ? 'expanded' : ''}`}>
        <div 
          onClick={() => setSmartOpen(!smartOpen)} 
          style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            padding: '18px 24px', 
            cursor: 'pointer',
            background: '#ffffff'
          }}
        >
          <span style={{ fontWeight: '800', fontSize: '20px', color: 'var(--text-main)', letterSpacing: '0.5px' }}>SMART VIEW</span>
          <div 
            style={{ 
              width: '40px', 
              height: '40px', 
              borderRadius: '50%', 
              backgroundColor: 'var(--primary-orange)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              transform: smartOpen ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.3s ease',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            <svg 
              viewBox="0 0 24 24" 
              width="20" 
              height="20" 
              fill="none" 
              stroke="#ffffff" 
              strokeWidth="3"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </div>
        </div>
        
        <div 
          style={{ 
            maxHeight: smartOpen ? '360px' : '0px', 
            overflow: 'hidden', 
            transition: 'max-height 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
            background: '#ffffff',
            borderTop: smartOpen ? '1.5px solid #f6f5f4' : 'none'
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div 
              onClick={() => navigateTo('#live-orders?filter=noresponse')}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 24px', cursor: 'pointer', borderBottom: '1.5px solid #f6f5f4' }}
            >
              <span style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ display: 'inline-block', width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#FC0000' }}></span>
                No Response
              </span>
              <span style={{ background: '#f5efe9', color: '#2a2726', fontWeight: '800', fontSize: '13px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '50%' }}>
                {noResponseCount}
              </span>
            </div>

            <div 
              onClick={() => navigateTo('#live-orders?filter=acknowledged')}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 24px', cursor: 'pointer', borderBottom: '1.5px solid #f6f5f4' }}
            >
              <span style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ display: 'inline-block', width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#F28C28' }}></span>
                Acknowledged
              </span>
              <span style={{ background: '#f5efe9', color: '#2a2726', fontWeight: '800', fontSize: '13px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '50%' }}>
                {acknowledgedCount}
              </span>
            </div>

            <div 
              onClick={() => navigateTo('#live-orders?filter=booked')}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 24px', cursor: 'pointer', borderBottom: '1.5px solid #f6f5f4' }}
            >
              <span style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ display: 'inline-block', width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#2563EB' }}></span>
                Booked
              </span>
              <span style={{ background: '#f5efe9', color: '#2a2726', fontWeight: '800', fontSize: '13px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '50%' }}>
                {bookedCount}
              </span>
            </div>

            <div 
              onClick={() => navigateTo('#live-orders?filter=received')}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 24px', cursor: 'pointer', borderBottom: '1.5px solid #f6f5f4' }}
            >
              <span style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ display: 'inline-block', width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#22C55E' }}></span>
                Received
              </span>
              <span style={{ background: '#f5efe9', color: '#2a2726', fontWeight: '800', fontSize: '13px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '50%' }}>
                {receivedCount}
              </span>
            </div>

            <div 
              onClick={() => navigateTo('#live-orders?filter=delayed')}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 24px', cursor: 'pointer' }}
            >
              <span style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ display: 'inline-block', width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#F3C82A' }}></span>
                Delayed
              </span>
              <span style={{ background: '#f5efe9', color: '#2a2726', fontWeight: '800', fontSize: '13px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '50%' }}>
                {delayedCount}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Order History Card */}
      <div 
        className="menu-card" 
        onClick={() => navigateTo('#order-history')} 
        style={{ 
          cursor: 'pointer', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          padding: '20px 24px', 
          background: '#ffffff', 
          border: 'none', 
          borderRadius: '16px', 
          width: '100%', 
          boxSizing: 'border-box',
          boxShadow: 'var(--shadow-sm)',
          marginBottom: '28px'
        }}
      >
        <span style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-main)' }}>Order history</span>
        <Icons.ChevronRight />
      </div>

      {/* 6. Rejected Orders Card */}
      <div 
        className="menu-card" 
        onClick={() => navigateTo('#rejected-orders')} 
        style={{ 
          cursor: 'pointer', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          padding: '20px 24px', 
          background: '#ffffff', 
          border: 'none', 
          borderRadius: '16px', 
          width: '100%', 
          boxSizing: 'border-box',
          boxShadow: 'var(--shadow-sm)',
          marginBottom: '28px'
        }}
      >
        <span style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-main)' }}>Rejected orders</span>
        <Icons.ChevronRight />
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 2. CREATE REQUEST VIEW COMPONENT
// ----------------------------------------------------
export function CreateRequestView({ state, navigateTo, goBack, addNotification, openModal, closeModal, setModalContent, cloneId }) {
  const [products, setProducts] = useState([
    { id: 1, productName: "", qty: "", units: "", description: "" }
  ]);
  const [listeningIndex, setListeningIndex] = useState(null);
  const [suggestedSupplier, setSuggestedSupplier] = useState("");
  const [suggestedSupplierPhone, setSuggestedSupplierPhone] = useState("");
  const [suggestedSupplierEmail, setSuggestedSupplierEmail] = useState("");
  const [suggestedSupplierRemarks, setSuggestedSupplierRemarks] = useState("");
  const [isManualSupplier, setIsManualSupplier] = useState(false);
  const [billTo, setBillTo] = useState("");
  const [shipTo, setShipTo] = useState("");
  const [transportMode, setTransportMode] = useState("");
  const [errors, setErrors] = useState({});

  // New Date, Priority and Document attachments states
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState("Normal");
  const [attachedFile, setAttachedFile] = useState(null);
  const [attachedFileName, setAttachedFileName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  // State updates are async, so two quick taps could both pass an
  // isSubmitting check and place the same request twice; a ref blocks the
  // second tap synchronously.
  const submitLockRef = useRef(false);

  const addProduct = () => {
    setProducts(prev => [
      ...prev,
      { id: Date.now() + Math.random(), productName: "", qty: "", units: "", description: "" }
    ]);
  };

  const removeProduct = (index) => {
    if (products.length <= 1) return;
    setProducts(prev => prev.filter((_, i) => i !== index));
    setErrors(prev => {
      const next = { ...prev };
      delete next[`productName_${index}`];
      delete next[`qty_${index}`];
      delete next[`units_${index}`];
      return next;
    });
  };

  const updateProduct = (index, field, value) => {
    setProducts(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const validateProductField = (index, field, value) => {
    let err = "";
    if (field === "productName") {
      if (!value.trim()) {
        err = "Product Name is required.";
      }
    } else if (field === "qty") {
      const parsed = parseFloat(value);
      if (!value) {
        err = "Quantity is required.";
      } else if (isNaN(parsed) || parsed <= 0) {
        err = "Quantity must be a positive number.";
      }
    } else if (field === "units") {
      if (!value) {
        err = "Units is required.";
      }
    }
    setErrors(prev => {
      const next = { ...prev };
      if (err) next[`${field}_${index}`] = err;
      else delete next[`${field}_${index}`];
      return next;
    });
  };

  // Clone details initialization
  useEffect(() => {
    if (cloneId && state.requests) {
      const clonedReq = state.requests.find(r => r.id === cloneId);
      if (clonedReq) {
        if (clonedReq.items && clonedReq.items.length > 0) {
          setProducts(clonedReq.items.map((it, idx) => ({
            id: idx + 1,
            productName: it.productName || "",
            qty: (it.qty !== undefined && it.qty !== null && it.qty !== "") ? String(it.qty) : (clonedReq.qty !== undefined && clonedReq.qty !== null ? String(clonedReq.qty) : ""),
            units: it.units || clonedReq.units || "Pieces",
            description: it.description || ""
          })));
        } else {
          setProducts([
            {
              id: 1,
              productName: clonedReq.productName || "",
              qty: (clonedReq.qty !== undefined && clonedReq.qty !== null && clonedReq.qty !== "") ? String(clonedReq.qty) : "",
              units: clonedReq.units || "Pieces",
              description: clonedReq.description || ""
            }
          ]);
        }
        setSuggestedSupplier(clonedReq.suggestedSupplier || "");
        setSuggestedSupplierPhone(clonedReq.suggestedSupplierPhone || "");
        setSuggestedSupplierEmail(clonedReq.suggestedSupplierEmail || "");
        setSuggestedSupplierRemarks(clonedReq.suggestedSupplierRemarks || "");
        if (clonedReq.suggestedSupplier && !state.suppliers.some(s => s.companyName.toLowerCase() === clonedReq.suggestedSupplier.toLowerCase())) {
          setIsManualSupplier(true);
        }
        const initialBillTo = clonedReq.billTo && BILL_TO_OPTIONS.includes(clonedReq.billTo)
          ? clonedReq.billTo
          : (BILL_TO_OPTIONS.includes("Alagiri Paper Mill Factory")
            ? (clonedReq.billTo && clonedReq.billTo.includes("DUPLEX") ? "Alagiri Duplex Factory" : "Alagiri Paper Mill Factory")
            : (BILL_TO_OPTIONS[0] || ""));
        setBillTo(initialBillTo);
        const validShipOptions = getShipToOptions(initialBillTo);
        const initialShipTo = clonedReq.shipTo && validShipOptions.includes(clonedReq.shipTo)
          ? clonedReq.shipTo
          : validShipOptions[0];
        setShipTo(initialShipTo);
        setTransportMode(clonedReq.transportMode || "");
        setDueDate(clonedReq.dueDate || "");
        setPriority(clonedReq.priority || "Normal");
        setAttachedFile(clonedReq.image || null);
        setAttachedFileName(clonedReq.imageName || "");
      }
    }
  }, [cloneId, state.requests, state.suppliers]);

  const validateField = (field, value) => {
    let err = "";
    if (field === "suggestedSupplier") {
      if (isManualSupplier && !value.trim()) {
        err = "Supplier Name is required.";
      }
    } else if (field === "suggestedSupplierPhone") {
      if (isManualSupplier && !value.trim()) {
        err = "Supplier Mobile Number is required.";
      } else if (value.trim()) {
        let stripped = value.trim();
        if (stripped.startsWith("+91")) {
          stripped = stripped.substring(3);
        } else if (stripped.startsWith("+")) {
          stripped = stripped.substring(1);
        }
        if (!/^\d+$/.test(stripped.replace(/[\s-]/g, ''))) {
          err = "Phone number must contain numbers only.";
        }
      }
    }
    setErrors(prev => {
      const next = { ...prev };
      if (err) next[field] = err;
      else delete next[field];
      return next;
    });
  };


  // Live Webcam state variables
  const [showWebcamModal, setShowWebcamModal] = useState(false);
  const [webcamStream, setWebcamStream] = useState(null);

  useEffect(() => {
    if (showWebcamModal && webcamStream) {
      const timer = setTimeout(() => {
        const video = document.getElementById("webcam-video-feed");
        if (video) {
          video.srcObject = webcamStream;
          video.play().catch(e => console.error("Webcam play error:", e));
        }
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [showWebcamModal, webcamStream]);

  const startWebcam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      setWebcamStream(stream);
      setShowWebcamModal(true);
      state.showToast("Camera Active", "Live camera initialized successfully.", "success");
    } catch (err) {
      console.warn("Webcam blocked or unavailable, falling back to file picker:", err);
      // Fallback: click standard camera file input
      const fallback = document.getElementById("camera-fallback-input");
      if (fallback) fallback.click();
    }
  };

  const stopWebcam = () => {
    if (webcamStream) {
      webcamStream.getTracks().forEach(track => track.stop());
      setWebcamStream(null);
    }
    setShowWebcamModal(false);
  };

  const capturePhoto = () => {
    const video = document.getElementById("webcam-video-feed");
    if (!video) return;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 800;
      canvas.height = video.videoHeight || 600;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      setAttachedFile(dataUrl);
      setAttachedFileName(`Camera_Capture_${Date.now()}.jpg`);
      state.showToast("Capture Success", "Document screenshot captured successfully.", "success");
      stopWebcam();
    } catch (err) {
      state.showToast("Capture Error", "Failed to capture snapshot.", "success");
    }
  };

  const compressAndReadImage = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");
          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 800;
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }
          canvas.width = width;
          canvas.height = height;
          ctx.drawImage(img, 0, 0, width, height);
          const compressedBase64 = canvas.toDataURL("image/jpeg", 0.7);
          resolve(compressedBase64);
        };
        img.onerror = (err) => reject(err);
        img.src = e.target.result;
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  };

  const handleCameraCapture = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const compressed = await compressAndReadImage(file);
      setAttachedFile(compressed);
      setAttachedFileName(file.name || `Camera_${Date.now()}.jpg`);
      state.showToast("Camera Success", "Document photo captured successfully.", "success");
    } catch (err) {
      state.showToast("Camera Error", "Failed to capture document photo.", "success");
    }
  };

  const handleImageFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const allowedExtensions = ["pdf", "xls", "xlsx", "doc", "docx", "jpg", "jpeg", "png"];
    const fileExt = file.name.split('.').pop().toLowerCase();
    if (!allowedExtensions.includes(fileExt)) {
      state.showToast("Security Block", "Unauthorized file format. Only PDF, Word, Excel, and image formats are allowed.", "success");
      e.target.value = ""; // Clear input
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      state.showToast("File Too Large", "Please choose a file smaller than 10 MB.", "success");
      e.target.value = "";
      return;
    }

    try {
      setAttachedFile(await readFileForUpload(file));
      setAttachedFileName(file.name);
      state.showToast("Upload Success", `${file.name} attached successfully.`, "success");
    } catch (err) {
      state.showToast("Upload Error", "Could not read the file. Please try again.", "success");
    }
  };

  const handleBillToChange = (val) => {
    setBillTo(val);
    const validShipOptions = getShipToOptions(val);
    if (!validShipOptions.includes(shipTo)) {
      setShipTo("");
    }
    if (errors.billTo) {
      setErrors(prev => {
        const next = { ...prev };
        delete next.billTo;
        return next;
      });
    }
  };

  const handleShipToChange = (val) => {
    setShipTo(val);
    if (errors.shipTo) {
      setErrors(prev => {
        const next = { ...prev };
        delete next.shipTo;
        return next;
      });
    }
  };
  const user = state.currentUser;
  const isEmployee = user.role === "Employee";

  const handleSubmit = async () => {
    if (isSubmitting || submitLockRef.current) return;

    const newErrors = {};
    products.forEach((prod, index) => {
      if (!prod.productName.trim()) {
        newErrors[`productName_${index}`] = "Product Name is required.";
      }
      const quantity = parseFloat(prod.qty);
      if (!prod.qty) {
        newErrors[`qty_${index}`] = "Quantity is required.";
      } else if (isNaN(quantity) || quantity <= 0) {
        newErrors[`qty_${index}`] = "Quantity must be a positive number.";
      }
      if (!prod.units) {
        newErrors[`units_${index}`] = "Units is required.";
      }
    });

    const isManualOrCustom = isManualSupplier || (suggestedSupplier.trim() && !state.suppliers.some(s => s.companyName.toLowerCase() === suggestedSupplier.trim().toLowerCase()));

    if (isManualOrCustom) {
      if (!suggestedSupplier.trim()) {
        newErrors.suggestedSupplier = "Supplier Name is required.";
      }
      if (!suggestedSupplierPhone.trim()) {
        newErrors.suggestedSupplierPhone = "Supplier Mobile Number is required.";
      } else {
        let stripped = suggestedSupplierPhone.trim();
        if (stripped.startsWith("+91")) stripped = stripped.substring(3);
        else if (stripped.startsWith("+")) stripped = stripped.substring(1);
        if (!/^\d+$/.test(stripped.replace(/[\s-]/g, ''))) {
          newErrors.suggestedSupplierPhone = "Supplier mobile number must contain digits only.";
        }
      }
    } else if (suggestedSupplierPhone.trim()) {
      let stripped = suggestedSupplierPhone.trim();
      if (stripped.startsWith("+91")) stripped = stripped.substring(3);
      else if (stripped.startsWith("+")) stripped = stripped.substring(1);
      if (!/^\d+$/.test(stripped.replace(/[\s-]/g, ''))) {
        newErrors.suggestedSupplierPhone = "Phone number must contain numbers only.";
      }
    }

    if (!billTo || !BILL_TO_OPTIONS.includes(billTo)) {
      newErrors.billTo = "Please select a valid Bill To location.";
    }
    const validShipOptions = getShipToOptions(billTo);
    if (!shipTo || !validShipOptions.includes(shipTo)) {
      newErrors.shipTo = "Please select a valid Ship To location.";
    }
    if (!dueDate || !dueDate.trim()) {
      newErrors.dueDate = "Due Date is required.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      state.showToast("Validation Error", "Please resolve all validation errors before submitting.", "success");
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);

    // Audit log / notification / webhook are secondary to the saved request:
    // they run after navigation and a failure in one never keeps the user on
    // this screen or stops the others.
    const runAfterSave = (tasks) => {
      tasks.forEach(task => {
        try {
          Promise.resolve(task()).catch(e => console.error("Post-save task failed:", e));
        } catch (e) {
          console.error("Post-save task failed:", e);
        }
      });
    };

    try {
      const imageRef = attachedFile ? await apiService.storeFile(attachedFile, attachedFileName || "attachment.jpg") : null;

      const items = products.map(p => ({
        productName: p.productName.trim(),
        qty: parseFloat(p.qty) || 1,
        units: p.units,
        description: normalizeMultiline(p.description)
      }));

      const primaryProduct = items[0] || { productName: "", qty: 1, units: "Pieces", description: "" };

      if (cloneId) {
        const original = state.requests.find(r => r.id === cloneId);
        if (original) {
          const fields = [
            { name: "Product Name", prev: original.productName, current: primaryProduct.productName, key: "productName" },
            { name: "Quantity", prev: original.qty, current: primaryProduct.qty, key: "qty" },
            { name: "Units", prev: original.units, current: primaryProduct.units, key: "units" },
            { name: "Priority", prev: original.priority, current: priority, key: "priority" },
            { name: "Bill To", prev: original.billTo, current: billTo, key: "billTo" },
            { name: "Ship To", prev: original.shipTo, current: shipTo, key: "shipTo" },
            { name: "Suggest Transporter Name", prev: original.transportMode, current: transportMode, key: "transportMode" },
            { name: "Due Date", prev: original.dueDate, current: dueDate, key: "dueDate" },
            { name: "Suggested Supplier", prev: original.suggestedSupplier, current: suggestedSupplier, key: "suggestedSupplier" },
            { name: "Description", prev: original.description, current: primaryProduct.description, key: "description" },
            { name: "Supplier Phone", prev: original.suggestedSupplierPhone, current: suggestedSupplierPhone, key: "suggestedSupplierPhone" },
            { name: "Supplier Email", prev: original.suggestedSupplierEmail, current: suggestedSupplierEmail, key: "suggestedSupplierEmail" },
            { name: "Supplier Remarks", prev: original.suggestedSupplierRemarks, current: suggestedSupplierRemarks, key: "suggestedSupplierRemarks" },
            { name: "Attachment File", prev: original.imageName, current: attachedFileName, key: "imageName" }
          ];

          const now = new Date();
          const editHistoryEntries = [];
          
          fields.forEach(f => {
            const prevVal = f.prev !== undefined && f.prev !== null ? String(f.prev).trim() : "";
            const currVal = f.current !== undefined && f.current !== null ? String(f.current).trim() : "";
            
            if (prevVal !== currVal) {
              editHistoryEntries.push({
                status: original.status,
                updatedBy: user.name,
                role: user.role,
                timestamp: now.toISOString(),
                remarks: `Field [${f.name}] modified from "${f.prev || 'None'}" to "${f.current || 'None'}".`
              });
              
              try {
                state.logEvent(
                  "Edit Request Field", 
                  String(f.prev || 'None'), 
                  String(f.current || 'None'), 
                  `User changed request ${original.id} [${f.name}]: ${f.prev || 'None'} -> ${f.current || 'None'}`
                );
              } catch (e) {}
            }
          });

          const updatedReq = {
            ...original,
            productName: primaryProduct.productName,
            qty: primaryProduct.qty,
            units: primaryProduct.units,
            description: primaryProduct.description,
            items,
            priority: priority || "Normal",
            billTo,
            shipTo: shipTo || billTo,
            transportMode: transportMode.trim(),
            dueDate: dueDate || original.dueDate,
            suggestedSupplier: suggestedSupplier || "",
            suggestedSupplierPhone: suggestedSupplierPhone || "",
            suggestedSupplierEmail: suggestedSupplierEmail || "",
            suggestedSupplierRemarks: suggestedSupplierRemarks || "",
            image: imageRef || original.image,
            imageName: attachedFileName || original.imageName,
            history: [...(original.history || []), ...editHistoryEntries]
          };

          const saved = await apiService.updateRequest(cloneId, updatedReq);
          const finalSaved = (saved && saved.id) ? saved : updatedReq;
          state.setRequests(prev => (prev || []).map(r => r.id === cloneId ? finalSaved : r));

          // Saved in the database - go Home first, then the side effects.
          navigateTo('#home');
          state.showToast("Success", `Request ${cloneId} revised and updated successfully.`, "success");
          runAfterSave([
            () => addNotification(
              "Request Revised",
              `Employee: ${user.name}\nRequest ID: ${cloneId}\nUpdated fields: ${editHistoryEntries.map(e => e.remarks.split(']')[0].replace('Field [', '')).join(', ')}`,
              "Admin"
            ),
            () => state.triggerWebhook("request.updated", finalSaved)
          ]);
          return;
        }
      }

      const reqId = `REQ-${Date.now()}`;

      const newReq = {
        id: reqId,
        employeeName: user.name,
        department: user.department || "General",
        date: new Date().toISOString(),
        createdDate: new Date().toLocaleDateString('en-GB'),
        createdTime: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        productName: primaryProduct.productName,
        qty: primaryProduct.qty,
        units: primaryProduct.units,
        description: primaryProduct.description,
        items,
        suggestedSupplier: suggestedSupplier || "",
        suggestedSupplierPhone: suggestedSupplierPhone || "",
        suggestedSupplierEmail: suggestedSupplierEmail || "",
        suggestedSupplierRemarks: suggestedSupplierRemarks || "",
        billTo,
        shipTo: shipTo || billTo,
        transportMode: transportMode.trim(),
        status: "Pending",
        dueDate: dueDate || "", // only the date the user actually entered - the PO shows a note when none was given
        priority: priority || "Normal",
        image: imageRef,
        imageName: attachedFileName || "",
        supplierId: (suggestedSupplier ? (state.suppliers.find(s => s.companyName?.toLowerCase() === suggestedSupplier?.toLowerCase())?.id || "") : ""),
        poNumber: "",
        poDate: "",
        lrCopy: null,
        history: [
          {
            status: "Pending",
            updatedBy: user.name,
            role: user.role,
            timestamp: new Date().toISOString(),
            remarks: "Initial request placed."
          }
        ]
      };

      const saved = await apiService.createRequest(newReq);
      const finalSaved = (saved && saved.id) ? saved : newReq;
      state.setRequests(prev => [finalSaved, ...(prev || []).filter(r => r.id !== finalSaved.id)]);

      // The request is now in the database: always return Home right away,
      // before any of the secondary work below.
      navigateTo('#home');
      state.showToast("Request Placed", `Request ${reqId} created successfully.`, "success");

      const timeStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      runAfterSave([
        () => state.logEvent("Created Request", "None", "Pending", `Created request ${reqId} for ${items.map(i => i.productName).join(', ')}.`),
        () => addNotification(
          "New Request Created",
          `Employee: ${user.name}\nDept: ${user.department || "General"}\nTime: ${timeStr}\nPriority: ${priority}\nRequest ID: ${reqId}`,
          "Admin"
        ),
        () => state.triggerWebhook("request.new", finalSaved)
      ]);
    } catch (err) {
      // Nothing was saved (or the save failed): stay on this screen with the
      // form intact so the user can retry.
      console.error("Failed to place request:", err);
      state.showToast("Could Not Place Request", err.message || "Failed to create request. Please try again.", "success");
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleVoiceInputForProduct = (e, index) => {
    e.preventDefault();
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.lang = 'en-US';
      recognition.interimResults = false;

      recognition.onstart = () => setListeningIndex(index);
      recognition.onresult = (event) => {
        const text = event.results[0][0].transcript;
        updateProduct(index, "description", (products[index]?.description ? products[index].description + " " + text : text));
      };
      recognition.onerror = () => setListeningIndex(null);
      recognition.onend = () => setListeningIndex(null);
      recognition.start();
    } else {
      setListeningIndex(index);
      let phrases = [
        "Replacement parts for main paper pulper conveyor belt. Urgently needed for mill shutdown next week.",
        "Urgent requirement: Heavy-duty 6204 bearings for utility pump assembly. Site Duplex Unit 1.",
        "Lubricating grease high temperature rating. Expected delivery directly to Kraft Mill Unit 2 warehouse."
      ];
      let phrase = phrases[Math.floor(Math.random() * phrases.length)];
      let charIdx = 0;
      const interval = setInterval(() => {
        if (charIdx < phrase.length) {
          updateProduct(index, "description", (products[index]?.description || "") + phrase.charAt(charIdx));
          charIdx++;
        } else {
          clearInterval(interval);
          setListeningIndex(null);
        }
      }, 30);
    }
  };

  return (
    <div>
      <header className="app-header">
        <div className="header-left">
          <button className="back-btn" onClick={() => (goBack || navigateTo)('#home')} style={{ cursor: 'pointer' }}>
            <Icons.Back />
          </button>
          <h1 style={{ fontSize: '20px' }}>{cloneId ? "Revise Request" : "Create Request"}</h1>
        </div>
      </header>

      <div style={{ paddingTop: '10px' }}>
        {/* Products Section with Multi-Product Support */}
        <div style={{ marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <label style={{ margin: 0, fontSize: '13px', fontWeight: '800', color: 'var(--text-main)' }}>
              Requested Products ({products.length})
            </label>
          </div>

          {products.map((prod, index) => (
            <div 
              key={prod.id || index}
              style={{
                background: 'var(--card-bg)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--border-radius-md)',
                padding: '16px',
                marginBottom: '14px',
                textAlign: 'left',
                boxShadow: 'var(--shadow-sm)',
                position: 'relative'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ 
                  background: '#ffedd5', 
                  color: 'var(--primary-orange)', 
                  fontWeight: '800', 
                  fontSize: '11px', 
                  padding: '3px 8px', 
                  borderRadius: '6px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.4px'
                }}>
                  Item {index + 1}
                </span>

                {products.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeProduct(index)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--status-red)',
                      fontSize: '12px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '2px 6px'
                    }}
                  >
                    ✕ Remove
                  </button>
                )}
              </div>

              <div className="form-group">
                <label>Product name</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="Enter product name" 
                  value={prod.productName} 
                  onChange={e => {
                    updateProduct(index, "productName", e.target.value);
                    validateProductField(index, "productName", e.target.value);
                  }} 
                  style={{ border: errors[`productName_${index}`] ? '1.5px solid var(--status-red)' : '1px solid var(--border-color)', cursor: 'text' }} 
                />
                {errors[`productName_${index}`] && <div style={{ color: 'var(--status-red)', fontSize: '11px', marginTop: '4px', textAlign: 'left' }}>{errors[`productName_${index}`]}</div>}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Qty</label>
                  <input 
                    type="number" 
                    className="form-control" 
                    placeholder="Enter quantity" 
                    value={prod.qty} 
                    onChange={e => {
                      updateProduct(index, "qty", e.target.value);
                      validateProductField(index, "qty", e.target.value);
                    }} 
                    style={{ border: errors[`qty_${index}`] ? '1.5px solid var(--status-red)' : '1px solid var(--border-color)', cursor: 'text' }} 
                  />
                  {errors[`qty_${index}`] && <div style={{ color: 'var(--status-red)', fontSize: '11px', marginTop: '4px', textAlign: 'left' }}>{errors[`qty_${index}`]}</div>}
                </div>
                <div className="form-group">
                  <label>Units</label>
                  <SearchSelect
                    value={prod.units}
                    onChange={v => {
                      updateProduct(index, "units", v);
                      validateProductField(index, "units", v);
                    }}
                    options={toOptions(UNIT_OPTIONS)}
                    placeholder="Select unit"
                    searchPlaceholder="Search unit..."
                    invalid={!!errors[`units_${index}`]}
                    ariaLabel="Units"
                  />
                  {errors[`units_${index}`] && <div style={{ color: 'var(--status-red)', fontSize: '11px', marginTop: '4px', textAlign: 'left' }}>{errors[`units_${index}`]}</div>}
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Description</label>
                <div className="textarea-container">
                  <textarea 
                    className="form-control" 
                    rows="2" 
                    placeholder="Enter item specifications..." 
                    value={prod.description} 
                    onChange={e => updateProduct(index, "description", e.target.value)}
                  ></textarea>
                  <button 
                    type="button"
                    className={`mic-btn ${listeningIndex === index ? 'listening' : ''}`} 
                    onClick={(e) => handleVoiceInputForProduct(e, index)} 
                    style={{ cursor: 'pointer' }}
                  >
                    <Icons.Mic />
                  </button>
                </div>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={addProduct}
            style={{
              width: '100%',
              backgroundColor: 'transparent',
              color: 'var(--primary-orange)',
              border: '1.5px dashed var(--primary-orange)',
              borderRadius: '12px',
              padding: '10px 16px',
              fontSize: '13px',
              fontWeight: '800',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              transition: 'all 0.2s ease',
              marginBottom: '18px'
            }}
          >
            + Add Product
          </button>
        </div>

        {/* Suggest Supplier Section */}
        <div style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', padding: '16px', marginBottom: '16px', background: 'var(--card-bg)', textAlign: 'left' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h4 style={{ fontSize: '12px', fontWeight: '800', margin: 0, textTransform: 'uppercase', color: 'var(--primary-orange)', letterSpacing: '0.5px' }}>
              Suggest Supplier (Optional)
            </h4>
            {isManualSupplier && (
              <button 
                type="button" 
                onClick={() => {
                  setIsManualSupplier(false);
                  setSuggestedSupplier("");
                  setSuggestedSupplierPhone("");
                }}
                style={{ 
                  background: 'none', 
                  border: 'none', 
                  color: 'var(--primary-orange)', 
                  fontSize: '12px', 
                  fontWeight: '700', 
                  cursor: 'pointer',
                  textDecoration: 'underline'
                }}
              >
                Select from list
              </button>
            )}
          </div>

          {!isManualSupplier ? (
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Choose Supplier</label>
              <SearchSelect
                value={suggestedSupplier}
                onChange={(name, typed) => {
                  if (name === "__MANUAL__") {
                    setIsManualSupplier(true);
                    // Carry over what was typed in the search, so it isn't typed twice.
                    setSuggestedSupplier(typed || "");
                    setSuggestedSupplierPhone("");
                  } else {
                    setSuggestedSupplier(name);
                    const s = state.suppliers.find(sup => sup.companyName === name);
                    setSuggestedSupplierPhone(s ? (s.whatsappNumber || s.phoneNumber || "") : "");
                  }
                }}
                options={[
                  { value: "", label: "No supplier (optional)" },
                  ...state.suppliers.map(sup => ({ value: sup.companyName, label: sup.companyName, keywords: supplierSearchText(sup), hint: sup.products || undefined }))
                ]}
                footerOptions={[{ value: "__MANUAL__", label: "+ Add Supplier Manually" }]}
                placeholder="Choose Supplier (Optional)"
                searchPlaceholder="Search supplier by name, phone or product..."
                emptyText="No saved supplier matches. Add it manually below."
                ariaLabel="Choose Supplier"
              />
            </div>
          ) : (
            <>
              <div className="form-group">
                <label>Supplier Name <span style={{ color: 'var(--status-red)' }}>*</span></label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="Enter supplier name" 
                  value={suggestedSupplier} 
                  onChange={e => { 
                    setSuggestedSupplier(e.target.value); 
                    validateField("suggestedSupplier", e.target.value); 
                  }} 
                  style={{ border: errors.suggestedSupplier ? '1.5px solid var(--status-red)' : '1px solid var(--border-color)', cursor: 'text' }} 
                />
                {errors.suggestedSupplier && <div style={{ color: 'var(--status-red)', fontSize: '11px', marginTop: '4px', textAlign: 'left' }}>{errors.suggestedSupplier}</div>}
              </div>

              <div className="form-group" style={{ marginTop: '12px', marginBottom: 0 }}>
                <label>Supplier Mobile Number <span style={{ color: 'var(--status-red)' }}>*</span></label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="Enter mobile number" 
                  value={suggestedSupplierPhone} 
                  onChange={e => { 
                    setSuggestedSupplierPhone(e.target.value); 
                    validateField("suggestedSupplierPhone", e.target.value); 
                  }} 
                  style={{ border: errors.suggestedSupplierPhone ? '1.5px solid var(--status-red)' : '1px solid var(--border-color)', cursor: 'text' }} 
                />
                {errors.suggestedSupplierPhone && <div style={{ color: 'var(--status-red)', fontSize: '11px', marginTop: '4px', textAlign: 'left' }}>{errors.suggestedSupplierPhone}</div>}
              </div>
            </>
          )}
        </div>

        {/* Bill To & Ship To Selection */}
        <div className="form-row">
          <div className="form-group">
            <label>Bill to</label>
            <SearchSelect
              value={billTo}
              onChange={v => handleBillToChange(v)}
              options={toOptions(BILL_TO_OPTIONS)}
              placeholder="Select Bill To..."
              searchPlaceholder="Search address..."
              invalid={!!errors.billTo}
              ariaLabel="Bill to"
            />
            {errors.billTo && <div style={{ color: 'var(--status-red)', fontSize: '11px', marginTop: '4px', textAlign: 'left' }}>{errors.billTo}</div>}
          </div>
          <div className="form-group">
            <label>Ship to</label>
            <SearchSelect
              value={shipTo}
              onChange={v => handleShipToChange(v)}
              options={toOptions(getShipToOptions(billTo))}
              placeholder="Select Ship To..."
              searchPlaceholder="Search address..."
              invalid={!!errors.shipTo}
              disabled={!billTo}
              ariaLabel="Ship to"
            />
            {errors.shipTo && <div style={{ color: 'var(--status-red)', fontSize: '11px', marginTop: '4px', textAlign: 'left' }}>{errors.shipTo}</div>}
          </div>
        </div>

        {/* Suggest Transporter Name Field */}
        <div className="form-group">
          <label>Suggest Transporter Name</label>
          <input 
            type="text" 
            className="form-control" 
            placeholder="e.g. Gokila lorry / Professional courier" 
            value={transportMode} 
            onChange={e => setTransportMode(e.target.value)} 
            style={{ cursor: 'text' }} 
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Due Date <span style={{ color: 'var(--status-red)' }}>*</span></label>
            <input 
              type="date" 
              className="form-control" 
              value={dueDate} 
              onChange={e => {
                setDueDate(e.target.value);
                if (errors.dueDate) {
                  setErrors(prev => {
                    const next = { ...prev };
                    delete next.dueDate;
                    return next;
                  });
                }
              }} 
              style={{ cursor: 'pointer', border: errors.dueDate ? '1.5px solid var(--status-red)' : undefined }} 
            />
            {errors.dueDate && (
              <div style={{ color: 'var(--status-red)', fontSize: '11px', marginTop: '4px' }}>
                {errors.dueDate}
              </div>
            )}
          </div>
          <div className="form-group">
            <label>Importance</label>
            <select 
              className="form-control" 
              value={priority} 
              onChange={e => setPriority(e.target.value)} 
              style={{ cursor: 'pointer' }}
            >
              <option value="Normal">Normal</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>
        </div>

        <div className="form-group" style={{ marginTop: '20px', textAlign: 'left' }}>
          <label style={{ fontSize: '13px', fontWeight: '800', marginBottom: '8px', display: 'block', color: 'var(--text-main)' }}>Attachment Document</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
            <button 
              type="button"
              onClick={startWebcam}
              style={{ 
                flex: 1,
                backgroundColor: '#ffffff', 
                color: 'var(--primary-orange)', 
                border: '2px solid var(--primary-orange)', 
                borderRadius: '12px', 
                padding: '10px 16px', 
                fontSize: '13px', 
                fontWeight: '800', 
                cursor: 'pointer', 
                display: 'inline-flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                gap: '8px', 
                height: '42px', 
                boxSizing: 'border-box',
                boxShadow: 'var(--shadow-sm)',
                transition: 'all 0.2s ease-in-out'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(230, 126, 53, 0.04)';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#ffffff';
                e.currentTarget.style.transform = 'none';
              }}
              onMouseDown={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <Icons.Camera size={16} />
              <span>Scan Document</span>
            </button>
            <input id="camera-fallback-input" type="file" accept="image/*" capture="environment" onChange={handleCameraCapture} style={{ display: 'none' }} />
            
            <label 
              style={{ 
                flex: 1,
                backgroundColor: '#1b1b1f', 
                color: '#ffffff', 
                border: 'none', 
                borderRadius: '12px', 
                padding: '10px 16px', 
                fontSize: '13px', 
                fontWeight: '800', 
                cursor: 'pointer', 
                display: 'inline-flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                gap: '8px', 
                height: '42px', 
                boxSizing: 'border-box',
                boxShadow: 'var(--shadow-sm)',
                transition: 'all 0.2s ease-in-out'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#2c2c30';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#1b1b1f';
                e.currentTarget.style.transform = 'none';
              }}
              onMouseDown={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <Icons.Upload size={16} />
              <span>Upload Document</span>
              <input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,image/*" onChange={handleImageFileSelect} style={{ display: 'none' }} />
            </label>
          </div>

          {attachedFile && (
            <div style={{ marginTop: '12px', display: 'inline-flex', alignItems: 'center', gap: '8px', background: '#f9f9f8', padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', position: 'relative' }}>
              <span style={{ fontSize: '20px' }}>📄</span>
              <span style={{ fontSize: '12px', fontWeight: 'bold', maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{attachedFileName || "Attached Document"}</span>
              <button 
                type="button" 
                onClick={() => { setAttachedFile(null); setAttachedFileName(""); }} 
                style={{ marginLeft: '10px', width: '20px', height: '20px', borderRadius: '50%', backgroundColor: 'var(--status-red)', color: '#fff', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 'bold', padding: 0 }}
              >
                ✕
              </button>
            </div>
          )}
        </div>

        <button 
          className="btn-dark" 
          onClick={handleSubmit} 
          disabled={isSubmitting}
          style={{ 
            marginTop: '10px', 
            cursor: isSubmitting ? 'not-allowed' : 'pointer',
            opacity: isSubmitting ? 0.7 : 1
          }}
        >
          {isSubmitting ? "Placing Request..." : (cloneId ? "Save & Resend" : "Place Request")}
        </button>
      </div>

      {showWebcamModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.92)', zIndex: 9999, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '24px', boxSizing: 'border-box', fontFamily: 'var(--font-family)' }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h4 style={{ color: '#fff', margin: 0, fontSize: '16px', fontWeight: '800', letterSpacing: '0.3px' }}>Scan Document</h4>
            <button onClick={stopWebcam} style={{ background: 'none', border: 'none', color: '#fff', fontSize: '24px', cursor: 'pointer', padding: '4px', lineHeight: '1' }}>✕</button>
          </div>

          {/* Video Container with overlay document frame */}
          <div style={{ position: 'relative', flex: 1, margin: '20px 0', borderRadius: '16px', overflow: 'hidden', backgroundColor: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(255,255,255,0.1)' }}>
            <video id="webcam-video-feed" playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }}></video>
            
            {/* Document scanning overlay frame */}
            <div style={{ position: 'absolute', inset: '10%', border: '2.5px dashed var(--primary-orange)', borderRadius: '12px', pointerEvents: 'none', boxShadow: '0 0 0 9999px rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ color: 'rgba(255,255,255,0.75)', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1.2px', textAlign: 'center', textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>
                Align Document in Frame
              </div>
            </div>
          </div>

          {/* Shutter controls */}
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', paddingBottom: '10px' }}>
            <button 
              onClick={capturePhoto} 
              style={{
                width: '68px',
                height: '68px',
                borderRadius: '50%',
                backgroundColor: '#ffffff',
                border: '4px solid var(--primary-orange)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
                padding: 0
              }}
              title="Capture Scan"
            >
              <div style={{ width: '50px', height: '50px', borderRadius: '50%', backgroundColor: 'var(--primary-orange)', transition: 'transform 0.1s', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: '20px' }}>📷</span>
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export const isSupplierMatchingProduct = (supplierProducts, requestedProduct) => {
  if (!supplierProducts || !requestedProduct) return false;
  const supProds = supplierProducts.toLowerCase();
  const reqProd = requestedProduct.toLowerCase();
  
  if (supProds.includes(reqProd)) return true;
  
  const cleanedReq = reqProd
    .replace(/\d+/g, '')
    .replace(/\b(pcs|pc|kg|g|litre|litres|box|boxes|meter|meters|nos|feet|foot|drums|units|unit|length)\b/gi, '')
    .trim();
    
  if (!cleanedReq) return false;
  if (supProds.includes(cleanedReq)) return true;
  
  const words = cleanedReq.split(/[\s,.\-_/]+/).filter(w => w.length > 2);
  if (words.length === 0) return false;
  
  return words.some(word => supProds.includes(word));
};

// ----------------------------------------------------
// SUPPLIER PICKER SUB-COMPONENT (WITH SEARCH & HIGHLIGHTING)
// ----------------------------------------------------
export function SupplierPicker({ suppliers, currentSupplierId, onSelect, productName }) {
  const [query, setQuery] = useState("");

  const getSortedSuppliers = () => {
    const reqProd = productName || "";
    return [...suppliers].sort((a, b) => {
      const aMatches = isSupplierMatchingProduct(a.products, reqProd);
      const bMatches = isSupplierMatchingProduct(b.products, reqProd);
      
      if (aMatches && !bMatches) return -1;
      if (!aMatches && bMatches) return 1;

      const aRating = a.rating || 0;
      const bRating = b.rating || 0;
      if (bRating !== aRating) return bRating - aRating;

      const getTimestamp = (id) => {
        if (!id) return 0;
        const parts = id.split('-');
        if (parts.length > 1) {
          const ts = parseInt(parts[1]);
          if (!isNaN(ts) && ts > 100000) return ts;
        }
        return 0;
      };
      const aTs = getTimestamp(a.id);
      const bTs = getTimestamp(b.id);
      if (aTs !== bTs) return bTs - aTs;
      return a.companyName.localeCompare(b.companyName);
    });
  };

  const sorted = getSortedSuppliers();
  const newestSupplier = sorted.find(s => {
    if (!s.id) return false;
    const parts = s.id.split('-');
    return parts.length > 1 && !isNaN(parseInt(parts[1])) && parseInt(parts[1]) > 100000;
  }) || sorted[0];

  const filtered = sorted.filter(sup => 
    sup.companyName.toLowerCase().includes(query.toLowerCase()) ||
    (sup.products && sup.products.toLowerCase().includes(query.toLowerCase()))
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '4px 0' }}>
      <div className="form-group" style={{ marginBottom: '8px' }}>
        <input 
          type="text" 
          placeholder="Search supplier by name or products..." 
          className="form-control"
          value={query}
          onChange={e => setQuery(e.target.value)}
          style={{ cursor: 'text' }}
          autoFocus
        />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '300px', overflowY: 'auto', margin: '0 -24px', padding: '4px 24px' }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '20px' }}>
            No matching suppliers found.
          </div>
        ) : (
          filtered.map(sup => {
            const isRecommended = isSupplierMatchingProduct(sup.products, productName);
            return (
              <div 
                key={sup.id} 
                className="live-order-card" 
                style={{ 
                  padding: '12px', 
                  cursor: 'pointer', 
                  margin: '4px 0', 
                  border: currentSupplierId === sup.id ? '2.5px solid var(--primary-orange)' : '1.5px solid var(--border-color)', 
                  borderRadius: '8px', 
                  textAlign: 'left' 
                }} 
                onClick={() => onSelect(sup.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontWeight: '700', fontSize: '14px', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {sup.companyName}
                    {isRecommended && (
                      <span style={{ background: '#ffedd5', color: '#ea580c', fontSize: '10px', fontWeight: 'bold', padding: '2px 6px', borderRadius: '4px', border: '1px solid #ffd8a8' }}>
                        ★ Recommended
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ display: 'inline-flex' }}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <span key={i} style={{ color: i < (sup.rating || 5) ? '#fbbf24' : '#d1d5db', fontSize: '13px' }}>★</span>
                      ))}
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>Contact: {sup.contactPerson} | WA: {sup.whatsappNumber}</div>
                {sup.products && (
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', background: '#f9f9f8', padding: '4px 8px', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                    Products: {sup.products}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 3. REQUESTED ORDERS VIEW (ADMIN APPROVALS)
// ----------------------------------------------------
export function RequestedOrdersView({ state, navigateTo, goBack, addNotification, openModal, closeModal, setModalContent }) {
  const user = state.currentUser;
  const pendingRequests = state.requests.filter(r => (r.status === "Pending" || (r.status === "Rejected" && r.poNumber && r.rejectedFrom !== "RequestedOrders")) && (!r.deletedByUserIds || !r.deletedByUserIds.includes(user.id)));
  
  // URL Hash parameter tracking for selected order navigation (Requirement 8)
  const getSelectedIdFromHash = () => {
    const parts = window.location.hash.split('?');
    if (parts[1]) {
      const params = new URLSearchParams(parts[1]);
      return params.get('id') || null;
    }
    return null;
  };

  const [selectedRequestId, setSelectedRequestId] = useState(getSelectedIdFromHash());
  const [formData, setFormData] = useState({});
  const [ignoredSuggestions, setIgnoredSuggestions] = useState({});
  const [rejectedSuggestions, setRejectedSuggestions] = useState({});

  useEffect(() => {
    const handleHashChange = () => {
      setSelectedRequestId(getSelectedIdFromHash());
    };
    setSelectedRequestId(getSelectedIdFromHash());
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const getCardData = (reqId) => {
    const req = state.requests.find(r => r.id && String(r.id).trim() === String(reqId).trim());
    const reqItems = (req && req.items && req.items.length > 0)
      ? req.items.map(it => ({ ...it, qty: (it.qty !== undefined && it.qty !== null && it.qty !== "") ? it.qty : (req.qty || 1) }))
      : (req ? [{ productName: req.productName || "", qty: (req.qty !== undefined && req.qty !== null && req.qty !== "") ? req.qty : 1, units: req.units || "Pieces", description: req.description || "" }] : []);
    
    const saved = formData[reqId] || {};
    const mergedItems = (saved.items && saved.items.length > 0)
      ? saved.items
      : reqItems;

    const baseQty = (saved.qty !== undefined && saved.qty !== null && saved.qty !== "")
      ? saved.qty
      : ((req && req.qty !== undefined && req.qty !== null && req.qty !== "")
          ? req.qty
          : (mergedItems[0]?.qty || 1));

    return {
      productName: saved.productName || (req ? req.productName : "") || (mergedItems[0]?.productName || ""),
      qty: baseQty,
      units: saved.units || (req ? req.units : "") || (mergedItems[0]?.units || "Pieces"),
      description: saved.description !== undefined ? saved.description : (req ? req.description : ""),
      items: mergedItems,
      billTo: saved.billTo || (req ? req.billTo : "") || BILL_TO_OPTIONS[0],
      shipTo: saved.shipTo || (req ? (req.shipTo || req.billTo) : "") || BILL_TO_OPTIONS[0],
      transportMode: saved.transportMode !== undefined ? saved.transportMode : (req ? (req.transportMode || "") : ""),
      supplierId: saved.supplierId !== undefined
        ? saved.supplierId
        : ((req && req.status === "Rejected")
            ? ""
            : (req?.supplierId || (req?.suggestedSupplier ? (state.suppliers.find(s => s.companyName?.toLowerCase() === req.suggestedSupplier?.toLowerCase())?.id || "") : ""))),
      dueDate: saved.dueDate !== undefined ? saved.dueDate : (req ? (req.dueDate || "") : ""),
      priority: saved.priority !== undefined ? saved.priority : (req ? (req.priority || "Normal") : "Normal")
    };
  };

  const updateCardField = (id, field, value) => {
    setFormData(prev => {
      const existing = prev[id] || getCardData(id);
      return {
        ...prev,
        [id]: {
          ...existing,
          [field]: value
        }
      };
    });
  };

  const updateCardItem = (id, itemIndex, itemField, val) => {
    setFormData(prev => {
      const existing = prev[id] || getCardData(id);
      const itemsList = [...(existing.items || [])];
      if (itemsList[itemIndex]) {
        itemsList[itemIndex] = { ...itemsList[itemIndex], [itemField]: val };
      }
      const updatedCard = {
        ...existing,
        items: itemsList
      };
      if (itemIndex === 0) {
        if (itemField === 'productName') updatedCard.productName = val;
        if (itemField === 'qty') updatedCard.qty = val;
        if (itemField === 'units') updatedCard.units = val;
        if (itemField === 'description') updatedCard.description = val;
      }
      return {
        ...prev,
        [id]: updatedCard
      };
    });
  };

  const openSupplierPicker = (requestId) => {
    const handleSelect = (supId) => {
      updateCardField(requestId, "supplierId", supId);
      // Automatically hide suggested supplier recommendation card once user selects a supplier
      setIgnoredSuggestions(prev => ({ ...prev, [requestId]: true }));
      closeModal();
    };

    setModalContent(
      <SupplierPicker 
        suppliers={state.suppliers} 
        currentSupplierId={formData[requestId]?.supplierId} 
        onSelect={handleSelect} 
        productName={formData[requestId]?.productName}
      />,
      "Select Supplier"
    );
    openModal();
  };

  const handleApprovalBillToChange = (reqId, val) => {
    updateCardField(reqId, "billTo", val);
    const validShipOptions = getShipToOptions(val);
    const currentShipTo = formData[reqId]?.shipTo || formData[reqId]?.billTo;
    if (!validShipOptions.includes(currentShipTo)) {
      updateCardField(reqId, "shipTo", validShipOptions[0]);
    }
  };

  const handleApprovalShipToChange = (reqId, val) => {
    updateCardField(reqId, "shipTo", val);
  };

  const handleApprove = async (id) => {
    try {
      const req = state.requests.find(r => r.id && String(r.id).trim() === String(id).trim());
      if (!req) {
        state.showToast("Not Found", "Request not found in database.", "success");
        return;
      }
      let cardData = getCardData(id);

      // Auto-register manual supplier if supplierId is empty but suggested supplier is provided
      let finalSupplierId = cardData.supplierId;
      if (!finalSupplierId && req.suggestedSupplier) {
        const existingSup = state.suppliers.find(s => s.companyName.toLowerCase() === req.suggestedSupplier.toLowerCase());
        if (existingSup) {
          finalSupplierId = existingSup.id;
        } else {
          const newSup = await apiService.addSupplier({
            id: `sup-${Date.now()}`,
            companyName: req.suggestedSupplier,
            contactPerson: req.suggestedSupplier,
            whatsappNumber: req.suggestedSupplierPhone || "",
            phoneNumber: req.suggestedSupplierPhone || "",
            email: req.suggestedSupplierEmail || "",
            products: req.productName || "",
            rating: 5,
            remarks: req.suggestedSupplierRemarks || "Added from manual supplier request"
          });
          state.setSuppliers([...state.suppliers, newSup]);
          finalSupplierId = newSup.id;
        }
        cardData.supplierId = finalSupplierId;
      }

      const parsedQty = parseFloat(cardData.qty);
      const validQty = !isNaN(parsedQty) && parsedQty > 0 ? parsedQty : (parseFloat(req.qty) || 1);

      if (!cardData || !cardData.productName || !validQty || !cardData.supplierId || !cardData.billTo) {
        state.showToast("Validation Error", "Please ensure product name, quantity, supplier, and billing location are filled.", "success");
        return;
      }

      // A supplier that rejected this order can be chosen again (e.g. they
      // changed their mind); the list only marks them.
      const isReplacement = req.status === "Rejected";

      const user = state.currentUser;
      
      const fields = [
        { name: "Product Name", prev: req.productName, current: cardData.productName, key: "productName" },
        { name: "Quantity", prev: req.qty, current: validQty, key: "qty" },
        { name: "Units", prev: req.units, current: cardData.units, key: "units" },
        { name: "Description", prev: req.description, current: cardData.description, key: "description" },
        { name: "Bill To", prev: req.billTo, current: cardData.billTo, key: "billTo" },
        { name: "Ship To", prev: req.shipTo, current: cardData.shipTo, key: "shipTo" },
        { name: "Suggest Transporter Name", prev: req.transportMode, current: cardData.transportMode, key: "transportMode" },
        { name: "Supplier ID", prev: req.supplierId, current: cardData.supplierId, key: "supplierId" }
      ];

      const editHistoryEntries = [];
      const now = new Date();
      
      fields.forEach(f => {
        const prevVal = f.prev !== undefined && f.prev !== null ? String(f.prev).trim() : "";
        const currVal = f.current !== undefined && f.current !== null ? String(f.current).trim() : "";
        
        if (prevVal !== currVal) {
          editHistoryEntries.push({
            status: "No Response",
            updatedBy: user.name,
            role: user.role,
            timestamp: now.toISOString(),
            remarks: `Field [${f.name}] modified from "${f.prev || 'None'}" to "${f.current || 'None'}".`
          });
          
          state.logEvent(
            "Edit Request Field", 
            String(f.prev || 'None'), 
            String(f.current || 'None'), 
            `User changed request ${req.id} [${f.name}]: ${f.prev || 'None'} -> ${f.current || 'None'}`
          );
        }
      });

      const updatedHistory = [
        ...req.history,
        ...editHistoryEntries,
        {
          status: "No Response",
          userId: user.id,
          updatedBy: user.name,
          role: user.role,
          timestamp: now.toISOString(),
          remarks: isReplacement
            ? `Re-placed with another supplier after rejection. New PO generated (Order Placed).`
            : "Approved and PO generated (Order Placed)."
        }
      ];

      const cardItems = (cardData.items && cardData.items.length > 0)
        ? cardData.items.map((it, idx) => ({
            productName: (it.productName || (idx === 0 ? cardData.productName : "")).trim(),
            qty: !isNaN(parseFloat(it.qty)) ? parseFloat(it.qty) : (idx === 0 ? validQty : 1),
            units: it.units || (idx === 0 ? cardData.units : "Pieces"),
            description: normalizeMultiline(it.description)
          }))
        : (req.items && req.items.length > 0)
          ? req.items
          : [{ productName: cardData.productName, qty: validQty, units: cardData.units, description: cardData.description }];

      const updatedReq = {
        ...req,
        productName: cardData.productName,
        qty: (cardItems[0] && cardItems[0].qty !== undefined) ? cardItems[0].qty : validQty,
        units: cardData.units,
        description: cardData.description,
        items: cardItems,
        billTo: cardData.billTo,
        shipTo: cardData.shipTo || cardData.billTo,
        transportMode: (cardData.transportMode || "").trim(),
        supplierId: cardData.supplierId,
        dueDate: cardData.dueDate || req.dueDate || "",
        priority: cardData.priority || req.priority || "Normal",
        poNumber: `PO-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,
        poDate: new Date().toISOString(),
        status: "No Response",
        history: updatedHistory,
        // Re-placing a rejected order starts a fresh live cycle with the new
        // supplier: drop the dispatch date, WhatsApp thread, LR copy and
        // receipt data that belonged to the supplier who rejected it.
        ...(isReplacement ? {
          expectedDispatchDate: "",
          supplierAsk: null,
          lrCopy: null,
          lrFileName: "",
          proofOfReceipt: null,
          proofOfReceiptName: "",
          actualDeliveryDate: null
        } : {})
      };

      const saved = await apiService.updateRequest(id, updatedReq);
      if (!saved) {
        throw new Error("Failed to update database. API returned empty response.");
      }
      state.setRequests(prev => prev.map(r => r.id === id ? saved : r));

      state.logEvent(isReplacement ? "Re-placed Rejected Order" : "Approved Request & Edited", req.status, "No Response", `Admin ${isReplacement ? 're-placed' : 'approved'} ${id}. Assigned Supplier ID: ${cardData.supplierId}`);
      addNotification("Request Approved", `${cardData.productName} requested by ${req.employeeName} has been approved.`, "Both");

      navigateTo(`#po-preview?id=${id}`);
    } catch (err) {
      setModalContent(
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: 'var(--status-red)', fontWeight: 'bold' }}>PO Approval Failure</p>
          <p>{err.message || "An unexpected error occurred during PO generation."}</p>
          <button className="btn-dark" onClick={closeModal} style={{ cursor: 'pointer' }}>Close</button>
        </div>,
        "Execution Error"
      );
      openModal();
    }
  };

  const handleReject = (id) => {
    let reason = "Denied by management.";
    setModalContent(
      <div style={{ textAlign: 'left' }}>
        <p style={{ fontSize: '13px', marginBottom: '12px' }}>Enter rejection reason:</p>
        <div className="form-group">
          <input 
            type="text" 
            className="form-control" 
            defaultValue={reason} 
            onChange={e => { reason = e.target.value; }} 
            style={{ cursor: 'text' }}
          />
        </div>
        <button 
          className="btn-orange" 
          onClick={async () => {
            const req = state.requests.find(r => r.id === id);
            const user = state.currentUser;
            const finalReason = (reason || "").trim() || "Denied by management.";
            const supplier = state.suppliers.find(s => s.id === req.supplierId);

            const updatedReq = {
              ...req,
              status: "Rejected",
              wasRejected: true,
              rejectedFrom: "RequestedOrders",
              rejections: [...(req.rejections || []), buildRejectionRecord(req, supplier, user, finalReason)],
              history: [...(req.history || []), {
                status: "Rejected",
                updatedBy: user.name,
                role: user.role,
                timestamp: new Date().toISOString(),
                remarks: finalReason
              }]
            };

            let saved;
            try {
              saved = await apiService.updateRequest(id, updatedReq);
            } catch (err) {
              state.showToast("Could Not Reject", err.message || "The rejection was not saved. Please try again.", "success");
              return;
            }
            state.setRequests(prev => prev.map(r => r.id === id ? saved : r));

            state.logEvent("Rejected Request", req.status, "Rejected", `Admin rejected ${id}. Reason: ${finalReason}`);
            addNotification("Request Rejected", `Request ${id} rejected. Reason: ${finalReason}`, "Both");
            state.triggerWebhook("request.rejected", saved);

            closeModal();
            navigateTo('#rejected-orders');
          }}
          style={{ width: '100%', cursor: 'pointer' }}
        >
          Confirm Reject
        </button>
      </div>,
      "Reject Request"
    );
    openModal();
  };

  const selectedReq = selectedRequestId 
    ? state.requests.find(r => r.id && String(r.id).trim() === String(selectedRequestId).trim()) 
    : null;

  useEffect(() => {
    // Route non-Pending, non-eligible requests
    if (selectedReq) {
      if (selectedReq.status === "Rejected" && (!selectedReq.poNumber || selectedReq.rejectedFrom === "RequestedOrders")) {
        navigateTo('#rejected-orders', { replace: true });
      } else if (selectedReq.status !== "Pending" && selectedReq.status !== "Rejected") {
        navigateTo(`#order-details?id=${selectedReq.id}`, { replace: true });
      }
    }
  }, [selectedReq, navigateTo]);

  if (state.initialLoading) {
    return (
      <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
        <p style={{ fontWeight: 600 }}>Loading requested orders...</p>
      </div>
    );
  }

  return (
    <div>
      <header className="app-header">
        <div className="header-left">
          <button 
            className="back-btn" 
            onClick={() => {
              if (selectedRequestId) {
                setSelectedRequestId(null);
                (goBack || navigateTo)('#requested-orders');
              } else {
                (goBack || navigateTo)('#home');
              }
            }} 
            style={{ cursor: 'pointer' }}
          >
            <Icons.Back />
          </button>
          <h1 style={{ fontSize: '20px' }}>
            {selectedReq ? 'Request details' : 'Requested orders'}
          </h1>
        </div>
        <div className="header-right">
          <div style={{ background: '#e5dec9', fontSize: '12px', fontWeight: '800', padding: '4px 8px', borderRadius: '4px', color: 'var(--text-main)' }}>
            {pendingRequests.length}
          </div>
        </div>
      </header>

      <div style={{ paddingTop: '10px' }}>
        {selectedRequestId && !selectedReq ? (
          <div style={{ padding: '40px 20px', textAlign: 'center', background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '16px', boxShadow: 'var(--shadow-sm)' }}>
            <Icons.Warning />
            <p style={{ fontWeight: 800, margin: '14px 0 6px 0', fontSize: '16px', color: 'var(--text-main)' }}>Request "{selectedRequestId}" Not Found</p>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '18px' }}>The requested order could not be found or has been processed.</p>
            <button className="btn-orange" onClick={() => { window.location.hash = '#requested-orders'; setSelectedRequestId(null); }} style={{ width: 'auto', padding: '10px 20px', fontSize: '12px', cursor: 'pointer' }}>
              Back to Requested Orders
            </button>
          </div>
        ) : !selectedReq ? (
          pendingRequests.length === 0 ? (
            <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <Icons.Warning />
              <p style={{ fontWeight: 600, marginTop: '8px' }}>No pending requested orders.</p>
            </div>
          ) : (
            <>
              {pendingRequests.map((req, idx) => (
                <div 
                  key={req.id} 
                  className="requested-order-overview-card"
                  onClick={() => {
                    window.location.hash = `#requested-orders?id=${req.id}`;
                    setSelectedRequestId(req.id);
                  }}
                  style={{ 
                    background: 'var(--card-bg)', 
                    border: '1px solid var(--border-color)', 
                    borderRadius: '16px', 
                    padding: '16px', 
                    marginBottom: '14px', 
                    cursor: 'pointer',
                    boxShadow: 'var(--shadow-sm)',
                    textAlign: 'left',
                    transition: 'all 0.2s ease',
                    position: 'relative'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--primary-orange)' }}>
                      {req.id}
                    </div>
                  </div>
                  
                  <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '6px' }}>
                    {req.productName} {req.items && req.items.length > 1 ? <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--primary-orange)', background: '#fff7ed', padding: '2px 6px', borderRadius: '4px', border: '1px solid #fed7aa', marginLeft: '6px' }}>+{req.items.length - 1} more item{req.items.length > 2 ? 's' : ''}</span> : null} <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-muted)' }}>({req.qty} {req.units})</span>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '4px 10px', fontSize: '12px', color: 'var(--text-muted)', paddingTop: '6px', borderTop: '1px dashed var(--border-color)' }}>
                    <div>Requested by: <b style={{ color: 'var(--text-main)' }}>{req.employeeName || "Employee"}</b></div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 10px' }}>
                      {req.dueDate && <div>Due: <b style={{ color: 'var(--primary-orange)' }}>{formatDueDate(req.dueDate)}</b></div>}
                      <div>Date: <b style={{ color: 'var(--text-main)' }}>{new Date(req.date).toLocaleDateString('en-GB')}</b></div>
                    </div>
                  </div>
                </div>
              ))}
            </>
          )
        ) : (
          /* Request Details / Review Page for Selected Order */
          (() => {
            const req = selectedReq;
            const reqItems = (req.items && req.items.length > 0)
              ? req.items
              : [{ productName: req.productName || "", qty: req.qty || 1, units: req.units || "Pieces", description: req.description || "" }];

            const current = getCardData(req.id);
            const currentItems = current.items && current.items.length > 0
              ? current.items
              : [{ productName: current.productName || req.productName || "", qty: current.qty || req.qty || 1, units: current.units || req.units || "Pieces", description: current.description || req.description || "" }];

            const isEmployee = state.currentUser.role === 'Employee';

            if (isEmployee) {
              const assignedSup = state.suppliers.find(s => s.id === req.supplierId || s.id === current.supplierId);
              return (
                <div key={req.id} className="requested-order-card" style={{ textAlign: 'left' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                    <div style={{ fontSize: '14px', fontWeight: '800', color: 'var(--primary-orange)' }}>
                      Request ID: {req.id}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className={`status-badge ${req.status.toLowerCase().replace(/\s+/g, '-')}`} style={{ textTransform: 'uppercase', fontSize: '10px' }}>
                        {req.status}
                      </span>
                    </div>
                  </div>

                  {req.status === "Rejected" && <RejectionBanner req={req} />}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '14px' }}>
                    {currentItems.map((it, idx) => (
                      <div key={idx} style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '14px' }}>
                        {currentItems.length > 1 && (
                          <div style={{ fontSize: '11px', fontWeight: '800', color: 'var(--primary-orange)', textTransform: 'uppercase', marginBottom: '4px' }}>Item {idx + 1}</div>
                        )}
                        <div style={{ fontSize: '17px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '4px' }}>
                          {it.productName} <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-muted)' }}>({it.qty} {it.units})</span>
                        </div>
                        {it.description && (
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                            <b>Description:</b><MultilineText text={it.description} />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '14px', marginBottom: '14px', fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div><b>Bill To:</b> {current.billTo || req.billTo || BILL_TO_OPTIONS[0]}</div>
                    <div><b>Ship To:</b> {current.shipTo || req.shipTo || req.billTo || "ALAGIRI PAPER MILLS"}</div>
                    {req.transportMode && <div><b>Suggest Transporter Name:</b> <span style={{ fontWeight: '800', color: 'var(--primary-orange)' }}>{req.transportMode}</span></div>}
                    <div><b>Requested By:</b> {req.employeeName || "Employee"}</div>
                    <div><b>Request Date:</b> {new Date(req.date).toLocaleDateString('en-GB')}</div>
                    {req.dueDate && <div><b>Due Date:</b> <span style={{ fontWeight: '800', color: 'var(--primary-orange)' }}>{formatDueDate(req.dueDate)}</span></div>}
                    {req.priority && <div><b>Importance:</b> <span style={{ fontWeight: '800', color: req.priority === 'Urgent' ? 'var(--status-red)' : 'var(--text-main)' }}>{req.priority}</span></div>}
                    {assignedSup && <div><b>Assigned Supplier:</b> {assignedSup.companyName}</div>}
                    {!assignedSup && req.suggestedSupplier && <div><b>Suggested Supplier:</b> {req.suggestedSupplier}</div>}
                  </div>
                  
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 14px', fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center' }}>
                    ℹ️ Order request is pending Admin review and PO generation.
                  </div>
                </div>
              );
            }
            
            return (
              <div key={req.id} className="requested-order-card" style={{ textAlign: 'left' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <div style={{ fontSize: '14px', fontWeight: '800', color: 'var(--primary-orange)' }}>
                    Request ID: {req.id}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {req.status === 'Rejected' && (
                      <span style={{ fontSize: '10px', fontWeight: '800', color: '#c53030', background: '#fff5f5', border: '1px solid #fed7d7', borderRadius: '6px', padding: '2px 8px', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                        Re-order Required
                      </span>
                    )}
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {new Date(req.date).toLocaleDateString('en-GB')}
                    </div>
                  </div>
                </div>

                {req.status === "Rejected" && <RejectionBanner req={req} />}

                {/* Items List for Admin Editing */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
                  {currentItems.map((item, idx) => (
                    <div key={idx} style={{ background: '#fafaf9', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '12px' }}>
                      {currentItems.length > 1 && (
                        <div style={{ fontSize: '11px', fontWeight: '800', color: 'var(--primary-orange)', textTransform: 'uppercase', marginBottom: '8px' }}>
                          Item {idx + 1}
                        </div>
                      )}
                      
                      <div className="form-group" style={{ marginTop: '2px', marginBottom: '8px' }}>
                        <label style={{ fontSize: '11px' }}>Product name</label>
                        <input 
                          type="text" 
                          className="form-control" 
                          placeholder="Enter product name"
                          value={item.productName} 
                          onChange={e => updateCardItem(req.id, idx, "productName", e.target.value)} 
                        />
                      </div>

                      <div className="form-row" style={{ marginBottom: '8px' }}>
                        <div className="form-group">
                          <label style={{ fontSize: '11px' }}>Qty</label>
                          <input 
                            type="number" 
                            className="form-control" 
                            placeholder="Enter quantity"
                            value={item.qty} 
                            onChange={e => updateCardItem(req.id, idx, "qty", e.target.value)} 
                          />
                        </div>
                        <div className="form-group">
                          <label style={{ fontSize: '11px' }}>Units</label>
                          <input 
                            type="text" 
                            className="form-control" 
                            list="units-list" 
                            placeholder="Units (e.g. Pieces)"
                            value={item.units} 
                            onChange={e => updateCardItem(req.id, idx, "units", e.target.value)} 
                          />
                        </div>
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label style={{ fontSize: '11px' }}>Description</label>
                        <textarea 
                          className="form-control" 
                          rows="2" 
                          placeholder="Enter item specifications..."
                          value={item.description} 
                          onChange={e => updateCardItem(req.id, idx, "description", e.target.value)}
                        ></textarea>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Bill To & Ship To Selection in Admin Review */}
                <div className="form-row">
                  <div className="form-group">
                    <label>Bill to</label>
                    <SearchSelect
                      value={current.billTo || BILL_TO_OPTIONS[0]}
                      onChange={v => handleApprovalBillToChange(req.id, v)}
                      options={toOptions(BILL_TO_OPTIONS)}
                      searchPlaceholder="Search address..."
                      ariaLabel="Bill to"
                    />
                  </div>
                  <div className="form-group">
                    <label>Ship to</label>
                    <SearchSelect
                      value={current.shipTo || current.billTo || BILL_TO_OPTIONS[0]}
                      onChange={v => handleApprovalShipToChange(req.id, v)}
                      options={toOptions(getShipToOptions(current.billTo || BILL_TO_OPTIONS[0]))}
                      searchPlaceholder="Search address..."
                      ariaLabel="Ship to"
                    />
                  </div>
                </div>

                {/* Suggest Transporter Name in Admin Review */}
                <div className="form-group">
                  <label>Suggest Transporter Name</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="e.g. Gokila lorry / Professional courier" 
                    value={current.transportMode || ""} 
                    onChange={e => updateCardField(req.id, "transportMode", e.target.value)} 
                  />
                </div>

                {/* Due Date & Importance in Admin Review */}
                <div className="form-row" style={{ marginBottom: '14px' }}>
                  <div className="form-group">
                    <label>Due Date</label>
                    <input 
                      type="date" 
                      className="form-control" 
                      value={current.dueDate || ""} 
                      onChange={e => updateCardField(req.id, "dueDate", e.target.value)} 
                      style={{ cursor: 'pointer' }} 
                    />
                  </div>
                  <div className="form-group">
                    <label>Importance</label>
                    <select 
                      className="form-control" 
                      value={current.priority || "Normal"} 
                      onChange={e => updateCardField(req.id, "priority", e.target.value)} 
                      style={{ cursor: 'pointer' }}
                    >
                      <option value="Normal">Normal</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                  </div>
                </div>

                {/* Supplier Section */}
                {(() => {
                  const rejectedSupplierIds = getRejectedSupplierIds(req);
                  const isReplacement = req.status === "Rejected";
                  const prechosenSupplier = (!isReplacement && (req.supplierId || req.suggestedSupplier))
                    ? (state.suppliers.find(s => (req.supplierId && s.id === req.supplierId) || (req.suggestedSupplier && s.companyName?.toLowerCase() === req.suggestedSupplier?.toLowerCase())) || (req.suggestedSupplier ? { companyName: req.suggestedSupplier } : null))
                    : null;

                  const matchingSupplier = state.suppliers.find(s =>
                    !rejectedSupplierIds.includes(s.id) && (
                      (currentItems && currentItems.length > 0)
                        ? currentItems.some(it => isSupplierMatchingProduct(s.products, it.productName))
                        : isSupplierMatchingProduct(s.products, current.productName || req.productName)
                    )
                  );

                  const showSuggestion = !current.supplierId && matchingSupplier && !rejectedSuggestions[req.id];
                  const activeSupplier = showSuggestion ? matchingSupplier : state.suppliers.find(s => s.id === current.supplierId);

                  // Supplier name stays prominent; contact/phone and address sit
                  // underneath on their own lines in the secondary grey.
                  const renderSupplierDetails = (sup) => {
                    if (!sup) return null;
                    const phone = sup.phoneNumber || sup.whatsappNumber;
                    const contactLine = [
                      sup.contactPerson ? `Contact: ${sup.contactPerson}` : null,
                      phone ? `Phone: ${phone}` : null
                    ].filter(Boolean).join(' • ');
                    if (!contactLine && !sup.address) return null;
                    return (
                      <div style={{ fontSize: '12px', fontWeight: '500', color: 'var(--text-muted)', marginTop: '4px', lineHeight: '1.45', wordBreak: 'break-word' }}>
                        {contactLine && <div>{contactLine}</div>}
                        {sup.address && <div>{sup.address}</div>}
                      </div>
                    );
                  };

                  // Approve / Reject supplier: identical box, only the colour differs.
                  const supplierDecisionButtonStyle = {
                    flex: '1 1 0',
                    minWidth: 0,
                    height: '48px',
                    padding: '6px 10px',
                    fontSize: '12px',
                    fontWeight: '700',
                    lineHeight: '1.25',
                    borderRadius: '12px',
                    border: 'none',
                    color: '#ffffff',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    boxSizing: 'border-box',
                    overflow: 'hidden',
                    wordBreak: 'break-word',
                    transition: 'all 0.2s'
                  };

                  return (
                    <div className="form-group" style={{ marginBottom: '20px' }}>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: 'var(--text-main)', marginBottom: '6px' }}>Supplier</label>
                      {prechosenSupplier ? (
                        <div>
                          <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-main)', wordBreak: 'break-word' }}>
                            {prechosenSupplier.companyName}
                          </div>
                          {renderSupplierDetails(prechosenSupplier)}
                        </div>
                      ) : showSuggestion ? (
                        <div>
                          {/* Supplier Name & Details */}
                          <div style={{ marginBottom: '12px' }}>
                            <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', wordBreak: 'break-word' }}>
                              {matchingSupplier.companyName}
                            </div>
                            {renderSupplierDetails(matchingSupplier)}
                          </div>

                          {/* Matching Pair Buttons: Approve Supplier | Reject Supplier */}
                          <div style={{ display: 'flex', gap: '10px', width: '100%' }}>
                            <button
                              type="button"
                              onClick={() => {
                                updateCardField(req.id, "supplierId", matchingSupplier.id);
                                state.showToast("Supplier Approved", `Supplier set to ${matchingSupplier.companyName}`, "info");
                              }}
                              style={{ ...supplierDecisionButtonStyle, backgroundColor: 'var(--primary-orange)' }}
                            >
                              <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                Approve Supplier: {matchingSupplier.companyName}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejectedSuggestions(prev => ({ ...prev, [req.id]: true }));
                                updateCardField(req.id, "supplierId", "");
                              }}
                              style={{ ...supplierDecisionButtonStyle, backgroundColor: '#4B5563' }}
                            >
                              Reject Supplier
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <SearchSelect
                            value={current.supplierId || ""}
                            onChange={v => updateCardField(req.id, "supplierId", v)}
                            options={state.suppliers.map(s => {
                              const alreadyRejected = rejectedSupplierIds.includes(s.id);
                              return {
                                value: s.id,
                                label: `${s.companyName}${alreadyRejected ? " (rejected this order before)" : ""}`,
                                keywords: supplierSearchText(s),
                                hint: s.products || undefined
                              };
                            })}
                            placeholder="Choose Supplier"
                            searchPlaceholder="Search supplier by name, phone or product..."
                            emptyText="No supplier matches your search."
                            ariaLabel="Choose Supplier"
                          />
                          {activeSupplier && (
                            <div style={{ marginTop: '8px' }}>
                              <div style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-main)', wordBreak: 'break-word' }}>
                                {activeSupplier.companyName}
                              </div>
                              {renderSupplierDetails(activeSupplier)}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Bottom Action Buttons: Stacked Vertically */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '24px', width: '100%' }}>
                  <button 
                    type="button"
                    className="btn-generate-po" 
                    style={{ 
                      width: '100%', 
                      height: '48px', 
                      backgroundColor: '#1B1B1F', 
                      color: '#ffffff',
                      fontSize: '15px',
                      fontWeight: '700',
                      borderRadius: '16px',
                      border: 'none',
                      padding: '12px', 
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.18)',
                      boxSizing: 'border-box'
                    }} 
                    onClick={() => handleApprove(req.id)}
                  >
                    Generate PO
                  </button>
                  <button 
                    type="button"
                    className="btn-dark" 
                    style={{ 
                      width: '100%', 
                      height: '48px', 
                      backgroundColor: 'var(--status-red, #FC0000)', 
                      color: '#ffffff',
                      fontSize: '15px',
                      fontWeight: '700',
                      borderRadius: '16px',
                      border: 'none',
                      marginBottom: 0, 
                      padding: '12px', 
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 4px 12px rgba(252, 0, 0, 0.15)',
                      boxSizing: 'border-box'
                    }} 
                    onClick={() => handleReject(req.id)}
                  >
                    Reject
                  </button>
                </div>
              </div>
            );
          })()
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 4. PO PREVIEW VIEW COMPONENT
// ----------------------------------------------------
export function PoPreviewView({ state, navigateTo, goBack, requestId, addNotification }) {
  const req = state.requests.find(r => r.id && String(r.id).trim() === String(requestId).trim());
  if (state.initialLoading) return <p style={{ padding: '20px' }}>Loading PO details...</p>;
  if (!req) return <p style={{ padding: '20px' }}>Order not found</p>;

  const supplier = state.suppliers.find(s => s.id === req.supplierId) || {};
  const supplierPhone = supplier.whatsappNumber || supplier.phoneNumber || req.suggestedSupplierPhone || "";

  const items = (req.items && req.items.length > 0)
    ? req.items
    : [{ productName: req.productName, qty: req.qty, units: req.units, description: req.description }];

  const billToLines = getCompanyAddress(req.billTo, 'billTo');
  const shipToLines = getCompanyAddress(req.shipTo || req.billTo, 'shipTo');

  const formattedDueDate = formatDueDate(req.dueDate);
  const isUrgent = (req.priority || "").trim().toLowerCase() === "urgent";


  // Short caption that goes with the PDF (the full PO is in the file).
  const shareCaption = `Purchase Order ${req.poNumber}${formattedDueDate ? ` - book on or before ${formattedDueDate}` : ""}${isUrgent ? " (URGENT)" : ""}. Please acknowledge receipt and upload the LR copy once shipped.`;

  const makePoPdf = async () => {
    const { buildPoPdf } = await import('../services/poPdf');
    const { poDataFromOrder } = await import('../../shared/poData.js');
    const doc = buildPoPdf(poDataFromOrder(req, supplier, getPoSignatory(), getAddressBook()));
    const fileName = `PO-${String(req.poNumber || requestId).replace(/[^\w.-]+/g, '_')}.pdf`;
    return { doc, fileName };
  };

  const handleDownloadPdf = async () => {
    try {
      const { doc, fileName } = await makePoPdf();
      if (Capacitor.isNativePlatform()) {
        // The in-app browser can't save files; the share sheet offers "Save to Files/Drive".
        const { sharePoPdf } = await import('../services/poPdf');
        await sharePoPdf(doc, { fileName, text: shareCaption, phone: supplierPhone });
      } else {
        doc.save(fileName);
      }
    } catch (err) {
      state.showToast("Could Not Create PDF", err.message || "Please try again.", "success");
    }
  };

  const handleShareWhatsApp = async (e) => {
    const btn = e?.currentTarget;
    if (btn) btn.disabled = true;
    let result;
    try {
      const { doc, fileName } = await makePoPdf();
      const { sharePoPdf } = await import('../services/poPdf');
      result = await sharePoPdf(doc, { fileName, text: shareCaption, phone: supplierPhone });
    } catch (err) {
      if (btn) btn.disabled = false;
      state.showToast("Could Not Share PO", err.message || "Please try again.", "success");
      return;
    }
    if (btn) btn.disabled = false;
    if (result === 'cancelled') return; // nothing was sent, so keep the order as it is
    if (result === 'downloaded') {
      state.showToast("PO PDF Downloaded", "Attach the downloaded PDF in the WhatsApp chat that just opened.", "success");
    }

    // Set status to No Response (Order Placed)
    const updatedHistory = [...req.history, {
      status: "No Response",
      updatedBy: state.currentUser.name,
      role: state.currentUser.role || "Admin",
      timestamp: new Date().toISOString(),
      remarks: "PO PDF shared via WhatsApp."
    }];
    const updatedReq = { ...req, status: "No Response", history: updatedHistory };
    const saved = await apiService.updateRequest(requestId, updatedReq);
    state.setRequests(state.requests.map(r => r.id === requestId ? saved : r));

    state.logEvent("WhatsApp Message Sent", "No Response", "No Response", `Sent PO PDF via WhatsApp to ${supplier.companyName || "supplier"}`);
    addNotification("Order Placed", `Order ${requestId} status is now No Response (Awaiting Supplier Acknowledgment)`, "Both");
    state.triggerWebhook("status.changed", saved);

    navigateTo('#live-orders');
  };

  return (
    <div>
      <header className="app-header">
        <div className="header-left">
          <button className="back-btn" onClick={() => (goBack || navigateTo)('#requested-orders')} style={{ cursor: 'pointer' }}>
            <Icons.Back />
          </button>
          <h1 style={{ fontSize: '18px' }}>PO Preview</h1>
        </div>
      </header>

      <div>
        {/* Purchase Order Document Styled per Reference Layout */}
        <div className="po-document" style={{ background: '#ffffff', color: '#111827', border: '1.5px solid #d1d5db', borderRadius: '12px', padding: '24px', textAlign: 'left', boxShadow: '0 4px 16px rgba(0,0,0,0.06)' }}>
          
          {/* Row 1: BILL TO (Top Left) & PURCHASE ORDER Meta (Top Right) */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1.5px solid #e5e7eb', paddingBottom: '16px', marginBottom: '16px', gap: '16px' }}>
            <div style={{ flex: 1.2 }}>
              <div style={{ fontSize: '13px', fontWeight: '900', color: 'var(--primary-orange)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '4px' }}>
                BILL TO
              </div>
              <div style={{ fontSize: '14px', fontWeight: '800', color: '#111827', marginBottom: '2px' }}>
                {billToLines[0] || req.billTo || "ALAGIRI PAPER MILLS"}
              </div>
              {billToLines.slice(1).map((line, lIdx) => (
                <div key={lIdx} style={{ fontSize: '12px', color: '#4b5563', lineHeight: '1.4' }}>{line}</div>
              ))}
            </div>

            <div style={{ textAlign: 'right', flex: 1 }}>
              <div style={{ fontSize: '16px', fontWeight: '900', color: '#111827', letterSpacing: '0.8px' }}>
                PURCHASE ORDER
              </div>
              <div style={{ fontSize: '12px', fontWeight: '800', marginTop: '6px', color: '#374151' }}>
                <b>PO No:</b> <span style={{ color: 'var(--primary-orange)' }}>{req.poNumber}</span>
              </div>
              <div style={{ fontSize: '12px', color: '#4b5563', marginTop: '2px' }}>
                <b>PO Date:</b> {new Date(req.poDate).toLocaleDateString('en-GB')}
              </div>
              {req.dueDate && (
                <div style={{ fontSize: '12px', color: '#1f2937', marginTop: '3px' }}>
                  <b>Due Date:</b> <span style={{ fontWeight: '800', color: 'var(--primary-orange)' }}>{formattedDueDate}</span>
                </div>
              )}
            </div>
          </div>

          {/* Row 2: Supplier Details (Middle Left) & SHIP TO (Middle Right) */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1.5px solid #e5e7eb', paddingBottom: '16px', marginBottom: '16px', gap: '16px' }}>
            <div style={{ flex: 1.2 }}>
              <div style={{ fontSize: '13px', fontWeight: '900', color: 'var(--primary-orange)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '4px' }}>
                Supplier:
              </div>
              <div style={{ fontSize: '14px', fontWeight: '800', color: '#111827', marginBottom: '2px' }}>
                {supplier.companyName || "N/A"}
              </div>
              {supplier.address && <div style={{ fontSize: '12px', color: '#4b5563', lineHeight: '1.4' }}>{supplier.address}</div>}
              {supplier.contactPerson && <div style={{ fontSize: '12px', color: '#4b5563', marginTop: '2px' }}>Contact: {supplier.contactPerson}</div>}
              {supplierPhone && <div style={{ fontSize: '12px', color: '#4b5563', marginTop: '2px' }}>Ph: {supplierPhone}</div>}
            </div>

            <div style={{ textAlign: 'right', flex: 1 }}>
              <div style={{ fontSize: '13px', fontWeight: '900', color: 'var(--primary-orange)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '4px' }}>
                SHIP TO
              </div>
              <div style={{ fontSize: '14px', fontWeight: '800', color: '#111827', marginBottom: '2px' }}>
                {shipToLines[0] || req.shipTo || req.billTo || "ALAGIRI PAPER MILLS"}
              </div>
              {shipToLines.slice(1).map((line, lIdx) => (
                <div key={lIdx} style={{ fontSize: '12px', color: '#4b5563', lineHeight: '1.4' }}>{line}</div>
              ))}
            </div>
          </div>

          {/* Mode of Transport (Bold and clearly displayed) */}
          {req.transportMode && (
            <div style={{ background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '8px', padding: '10px 14px', marginBottom: '16px', fontSize: '13px', color: '#1f2937' }}>
              <b>Mode of Transport:</b> <span style={{ fontWeight: '900', color: 'var(--primary-orange)', fontSize: '14px', marginLeft: '6px' }}>{req.transportMode}</span>
            </div>
          )}

          {/* Urgent Order & Booking Deadline */}
          {(isUrgent || formattedDueDate || req.dueDate) && (
            <div style={{ marginBottom: '16px', textAlign: 'left' }}>
              {isUrgent && (
                <div style={{ 
                  color: '#dc2626', 
                  fontSize: '14px', 
                  fontWeight: '900', 
                  letterSpacing: '0.5px', 
                  marginBottom: (formattedDueDate || req.dueDate) ? '4px' : '0' 
                }}>
                  URGENT ORDER
                </div>
              )}
              {(formattedDueDate || req.dueDate) && (
                <div style={{ 
                  color: '#111827', 
                  fontSize: '13px', 
                  fontWeight: '800', 
                  letterSpacing: '0.3px' 
                }}>
                  BOOK ON OR BEFORE {formattedDueDate || req.dueDate}
                </div>
              )}
            </div>
          )}

          {/* Table of Items - Zero Pricing */}
          <table className="po-table" style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '20px' }}>
            <thead>
              <tr style={{ background: '#f3f4f6', borderBottom: '2px solid #d1d5db' }}>
                <th style={{ fontSize: '12px', fontWeight: '800', padding: '10px', textAlign: 'left', color: '#374151' }}>Item</th>
                <th style={{ fontSize: '12px', fontWeight: '800', padding: '10px', textAlign: 'right', color: '#374151', width: '1%', whiteSpace: 'nowrap' }}>Quantity</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #e5e7eb' }}>
                  <td style={{ padding: '12px 10px', textAlign: 'left' }}>
                    <div style={{ fontSize: '11px', color: 'var(--primary-orange)', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                      Item {idx + 1}
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: '600', color: '#111827', marginTop: '2px' }}>
                      {item.productName}
                    </div>
                    {/* Product description is main information - larger and bold with multiline preservation */}
                    {item.description && (
                      <div 
                        className="po-description"
                        style={{ 
                          fontSize: '13px', 
                          fontWeight: '600', 
                          color: '#1f2937', 
                          marginTop: '6px', 
                          lineHeight: '1.6', 
                          background: '#fafaf9', 
                          padding: '10px 14px', 
                          borderRadius: '8px', 
                          border: '1px solid #e5e7eb',
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word'
                        }}
                      >
                        <div style={{ fontSize: '11px', fontWeight: '800', color: '#6b7280', textTransform: 'uppercase', marginBottom: '4px', letterSpacing: '0.4px' }}>
                          Specifications / Description:
                        </div>
                        <MultilineText text={item.description} />
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '12px 10px', textAlign: 'right', verticalAlign: 'top', fontSize: '14px', fontWeight: '500', color: '#111827', whiteSpace: 'nowrap' }}>
                    {item.qty} {item.units}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="po-signature" style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px dashed #d1d5db', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div style={{ fontSize: '12px', color: '#4b5563', textAlign: 'left' }}>
              <div><b>Due Date:</b> <span style={{ fontWeight: '800', color: '#111827' }}>{formattedDueDate || "Within 7 days of PO"}</span></div>
              <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '2px' }}>Standard procurement terms apply</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              Authorized Signatory<br />
              <span style={{ fontWeight: '900', color: 'var(--primary-orange)', fontSize: '14px' }}>{getPoSignatory()}</span>
            </div>
          </div>
        </div>

        <div style={{ marginTop: '20px', marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button
            className="btn-orange"
            onClick={async () => {
              state.showToast("Sending...", "Sending PO to supplier on WhatsApp...", "success");
              try {
                const res = await apiService.sendPOWhatsApp(req.id);
                state.showToast("PO Sent", "Official PO sent to supplier on WhatsApp.", "success");
                addNotification("PO Dispatched", "Official PO dispatched via WhatsApp to " + (supplier.companyName || "supplier"), "Both");
                const updated = state.requests.map(r => r.id === req.id ? { ...r, status: "No Response", po_wamid: res?.wamid, po_sent_at: new Date().toISOString() } : r);
                state.setRequests(updated);
                navigateTo('#live-orders');
              } catch (err) {
                state.showToast("WhatsApp Error", err?.message || "Failed to send PO via WhatsApp Cloud API.", "success");
              }
            }}
            style={{
              width: '100%',
              backgroundColor: '#25D366',
              color: '#ffffff',
              border: 'none',
              padding: '12px 18px',
              borderRadius: '8px',
              fontWeight: '800',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: 'pointer'
            }}
          >
            <Icons.WhatsApp size={18} /> Send PO on WhatsApp
          </button>
          <button
            type="button"
            onClick={handleShareWhatsApp}
            style={{
              width: '100%',
              padding: '12px 18px',
              borderRadius: '8px',
              fontWeight: '800',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: 'pointer',
              backgroundColor: 'var(--card-bg, #ffffff)',
              color: 'var(--text-main, #1B1B1F)',
              border: '1px solid var(--border-color, #E5E7EB)'
            }}
          >
            Share PO PDF manually via WhatsApp
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            style={{
              width: '100%',
              padding: '12px 18px',
              borderRadius: '8px',
              fontWeight: '800',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: 'pointer',
              backgroundColor: 'var(--card-bg, #ffffff)',
              color: 'var(--text-main, #1B1B1F)',
              border: '1px solid var(--border-color, #E5E7EB)'
            }}
          >
            Download PDF
          </button>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 4B. PENDING ORDERS VIEW COMPONENT
// ----------------------------------------------------
export function PendingOrdersView({ state, navigateTo, goBack }) {
  const user = state.currentUser;
  const isEmployee = user.role === "Employee";

  const filteredRequests = state.requests.filter(r => r.status === "Pending" && (!r.deletedByUserIds || !r.deletedByUserIds.includes(user.id)));

  const sorted = [...filteredRequests].sort((a, b) => {
    return new Date(b.date) - new Date(a.date);
  });

  return (
    <div>
      <header className="app-header">
        <div className="header-left">
          <button className="back-btn" onClick={() => (goBack || navigateTo)('#home')} style={{ cursor: 'pointer' }}>
            <Icons.Back />
          </button>
          <h1 style={{ fontSize: '20px' }}>Pending Orders</h1>
        </div>
        <div className="header-right">
          <div style={{ background: '#ffedd5', fontSize: '12px', fontWeight: '800', padding: '4px 8px', borderRadius: '4px', color: '#ea580c' }}>
            {filteredRequests.length}
          </div>
        </div>
      </header>

      <div style={{ paddingTop: '10px' }}>
        {sorted.length === 0 ? (
          <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
            No pending orders found.
          </div>
        ) : (
          sorted.map(req => {
            return (
              <div key={req.id} className="live-order-card" onClick={() => navigateTo(`#requested-orders?id=${req.id}`)} style={{ cursor: 'pointer' }}>
                <div className="card-header-row">
                  <h3>{req.productName}</h3>
                  <span className="badge-view-details">Details</span>
                </div>
                
                <div className="card-product-line">
                  Qty - <b>{req.qty} {req.units}</b>
                </div>

                <div className="card-status-line">
                  <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>{req.id}</span>
                  <span className="status-badge pending">{req.status}</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------
// Requirement 17: STATUS FILTER BUTTON COMPONENT
// ----------------------------------------------------
function StatusFilterButton({ tab, count, isActive, onClick, gridColumn }) {
  const [isHovered, setIsHovered] = useState(false);

  const statusColors = {
    "No Response": "#FC0000",
    "Acknowledged": "#F28C28",
    "Booked": "#2563EB",
    "Received": "#22C55E",
    "Delayed": "#F3C82A"
  };

  const statusColor = statusColors[tab] || "#000000";
  const isDelayed = tab === "Delayed";

  let bg = "#ffffff";
  if (isActive) {
    bg = statusColor;
  } else if (isHovered) {
    bg = `${statusColor}18`;
  } else {
    bg = `${statusColor}08`;
  }

  let textColor = "#1B1B1F";
  if (isActive) {
    textColor = isDelayed ? "#000000" : "#ffffff";
  } else {
    textColor = isDelayed ? "#855D00" : statusColor;
  }

  let shadow = "none";
  if (isActive) {
    shadow = `0 4px 14px ${statusColor}55, 0 2px 4px rgba(0,0,0,0.06)`;
  } else if (isHovered) {
    shadow = `0 0 10px ${statusColor}44`;
  }

  return (
    <button 
      type="button" 
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        gridColumn: gridColumn || 'auto',
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '4px',
        padding: '6px 2px',
        minHeight: '56px', // grows with large phone text instead of clipping the label
        border: `2px solid ${statusColor}`,
        background: bg,
        color: textColor,
        borderRadius: '10px',
        cursor: 'pointer',
        boxShadow: shadow,
        transform: isActive ? 'translateY(-2px)' : isHovered ? 'translateY(-1px)' : 'none',
        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        width: '100%',
        boxSizing: 'border-box'
      }}
    >
      <span style={{ 
        fontSize: tab === "Acknowledged" ? '9px' : '10px', 
        lineHeight: '1.1', 
        textAlign: 'center', 
        whiteSpace: 'normal', 
        wordBreak: 'break-word', 
        fontWeight: '800' 
      }}>
        {tab}
      </span>
      <span style={{
        fontSize: '14px', // was 10px: hard to read at a glance
        lineHeight: '1.2',
        minWidth: '26px',
        textAlign: 'center',
        background: isActive ? (isDelayed ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.25)') : `${statusColor}22`,
        // yellow on pale yellow was too faint for Delayed, so use its dark text colour
        color: isActive ? (isDelayed ? '#000000' : '#ffffff') : (isDelayed ? '#855D00' : statusColor),
        padding: '2px 8px',
        borderRadius: '10px',
        fontWeight: '900',
        transition: 'all 0.25s'
      }}>
        {count}
      </span>
    </button>
  );
}

// ----------------------------------------------------
// 5. LIVE ORDERS VIEW COMPONENT
// ----------------------------------------------------
export function LiveOrdersView({ state, navigateTo, goBack }) {
  const user = state.currentUser;
  const isEmployee = user.role === "Employee";

  const urlParams = new URLSearchParams(window.location.hash.split('?')[1] || "");
  const filterParam = urlParams.get('filter');

  const fourteenDaysMs = 14 * 24 * 60 * 60 * 1000;
  const isWithin14Days = (dateIso) => {
    if (!dateIso) return true;
    return (new Date() - new Date(dateIso)) <= fourteenDaysMs;
  };

  const [activeTab, setActiveTab] = useState(() => {
    if (filterParam) {
      const normalized = filterParam.toLowerCase().replace(/ /g, '');
      if (normalized === 'noresponse') return 'No Response';
      if (normalized === 'acknowledged') return 'Acknowledged';
      if (normalized === 'booked') return 'Booked';
      if (normalized === 'received') return 'Received';
      if (normalized === 'delayed') return 'Delayed';
    }
    return 'No Response';
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [askingId, setAskingId] = useState(null);

  const handleAskSupplier = async (e, req) => {
    e.stopPropagation();
    if (askingId) return;
    setAskingId(req.id);
    try {
      const saved = await apiService.askSupplierAvailability(req.id);
      state.setRequests(state.requests.map(r => r.id === req.id ? saved : r));
      state.showToast("WhatsApp Sent", `Availability request sent for ${req.productName}.`, "success");
    } catch (err) {
      state.showToast("Could Not Send WhatsApp Message", err.message || "Please try again.", "success");
    } finally {
      setAskingId(null);
    }
  };

  // Track hash changes to update activeTab if navigated via smart view
  useEffect(() => {
    const handleHashChange = () => {
      const params = new URLSearchParams(window.location.hash.split('?')[1] || "");
      const f = params.get('filter');
      if (f) {
        const normalized = f.toLowerCase().replace(/ /g, '');
        if (normalized === 'noresponse') setActiveTab('No Response');
        if (normalized === 'acknowledged') setActiveTab('Acknowledged');
        if (normalized === 'booked') setActiveTab('Booked');
        if (normalized === 'received') setActiveTab('Received');
        if (normalized === 'delayed') setActiveTab('Delayed');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Re-fetch live orders & notifications every 10s while visible so WhatsApp replies show up promptly
  useEffect(() => {
    let isMounted = true;
    const pollLive = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const fresh = await apiService.getRequests();
        if (isMounted && Array.isArray(fresh)) state.setRequests(fresh);
        if (state.setNotifications) {
          const freshNotifs = await apiService.getNotifications();
          if (isMounted && Array.isArray(freshNotifs)) state.setNotifications(freshNotifs);
        }
      } catch {}
    };
    const intervalId = setInterval(pollLive, 10000);
    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, []);

  let filteredRequests = isEmployee 
    ? state.requests.filter(r => r.employeeName === user.name) 
    : state.requests;

  if (activeTab === "Received") {
    filteredRequests = filteredRequests.filter(r => r.status === "Received" && isWithin14Days(r.actualDeliveryDate));
  } else {
    filteredRequests = filteredRequests.filter(r => r.status === activeTab);
  }

  // Apply Smart Search (Requirement 11)
  if (searchQuery.trim()) {
    const kws = searchQuery.toLowerCase().split(/\s+/).filter(k => k.trim());
    filteredRequests = filteredRequests.filter(r => {
      const prodName = (r.productName || "").toLowerCase();
      const desc = (r.description || "").toLowerCase();
      const poNum = (r.poNumber || r.id || "").toLowerCase();
      const supName = (state.suppliers.find(s => s.id === r.supplierId)?.companyName || r.suggestedSupplier || "").toLowerCase();
      return kws.every(kw => prodName.includes(kw) || desc.includes(kw) || poNum.includes(kw) || supName.includes(kw));
    });
  }

  const sorted = [...filteredRequests].sort((a, b) => {
    return new Date(b.date) - new Date(a.date);
  });

  return (
    <div>
      <header className="app-header">
        <div className="header-left">
          <button className="back-btn" onClick={() => (goBack || navigateTo)('#home')} style={{ cursor: 'pointer' }}>
            <Icons.Back />
          </button>
          <h1 style={{ fontSize: '20px' }}>Live orders</h1>
        </div>
        <div className="header-right">
          <div style={{ background: '#e5dec9', fontSize: '12px', fontWeight: '800', padding: '4px 8px', borderRadius: '4px', color: 'var(--text-main)' }}>
            {filteredRequests.length}
          </div>
        </div>
      </header>

      <div style={{ paddingTop: '10px' }}>
        {/* Smart Search Bar */}
        <div style={{ marginBottom: '16px', position: 'relative' }}>
          <input 
            type="text" 
            className="form-control" 
            placeholder="Search by PO number, product name, supplier, or description..." 
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ 
              paddingLeft: '38px', 
              borderRadius: '12px', 
              height: '42px', 
              fontSize: '13px', 
              cursor: 'text',
              border: '1px solid var(--border-color)',
              boxShadow: 'var(--shadow-sm)'
            }}
          />
          <div style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </div>
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery("")}
              style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
            >
              ✕
            </button>
          )}
        </div>
        {/* Tab Filters (Requirement 17 Grid Layout & Workflow Styling) */}
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(4, 1fr)', 
          gap: '8px', 
          marginBottom: '16px', 
          background: '#ffffff', 
          borderRadius: '16px', 
          padding: '12px 10px', 
          boxShadow: 'var(--shadow-sm)',
          border: '1px solid var(--border-color)',
          boxSizing: 'border-box'
        }}>
          {["No Response", "Acknowledged", "Booked", "Received", "Delayed"].map(tab => {
            let count = 0;
            if (tab === "Received") {
              count = isEmployee 
                ? state.requests.filter(r => r.employeeName === user.name && r.status === "Received" && isWithin14Days(r.actualDeliveryDate)).length
                : state.requests.filter(r => r.status === "Received" && isWithin14Days(r.actualDeliveryDate)).length;
            } else {
              count = isEmployee
                ? state.requests.filter(r => r.employeeName === user.name && r.status === tab).length
                : state.requests.filter(r => r.status === tab).length;
            }
            
            return (
              <StatusFilterButton 
                key={tab} 
                tab={tab} 
                count={count} 
                isActive={activeTab === tab} 
                onClick={() => setActiveTab(tab)} 
                gridColumn={tab === "Delayed" ? "2 / 3" : undefined}
              />
            );
          })}
        </div>

        {sorted.length === 0 ? (
          <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--card-bg)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
            {searchQuery.trim() ? "No matching orders found." : `No active orders in "${activeTab}" stage.`}
          </div>
        ) : (
          sorted.map(req => {
            const supplier = state.suppliers.find(s => s.id === req.supplierId) || { companyName: "Not Assigned" };
            const displayPoNumber = req.poNumber || req.id;
            return (
              <div key={req.id} className="live-order-card" onClick={() => navigateTo(`#order-details?id=${req.id}`)} style={{ cursor: 'pointer' }}>
                <div className="card-header-row">
                  <h3>{supplier.companyName}</h3>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {req.status === "No Response" && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigateTo(`#create-request?clone=${req.id}`);
                        }}
                        style={{
                          backgroundColor: 'var(--primary-orange)',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '4px 10px',
                          fontSize: '11px',
                          fontWeight: '800',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          boxShadow: 'var(--shadow-sm)',
                          transition: 'all 0.2s',
                          boxSizing: 'border-box',
                          height: '24px',
                          lineHeight: '1'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#d36c28'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--primary-orange)'}
                      >
                        Recent Order
                      </button>
                    )}
                    <span className="badge-view-details">View Details</span>
                  </div>
                </div>
                
                <div className="card-product-line">
                  Product name - <b>{req.productName}</b> ({req.qty} {req.units})
                </div>

                {/* Supplier availability request dormant */ null}

                <div className="card-status-line">
                  <span style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: '800' }}>PO: {displayPoNumber}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    {(req.needs_call === 1 || req.needs_call === '1') && (
                      <span style={{ background: '#fee2e2', color: '#dc2626', border: '1px solid #f87171', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: '800' }}>
                        📞 Call Supplier
                      </span>
                    )}
                    {(() => {
                      const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
                      const dDate = req.dispatch_date || req.expectedDispatchDate;
                      const isBooked = req.booking_status === 'booked' || req.status === 'Booked';
                      const isOverdue = dDate && dDate < todayStr && !isBooked && req.status !== 'Received';
                      if (isOverdue) {
                        return (
                          <span style={{ background: '#fef2f2', color: '#ef4444', border: '1px solid #fca5a5', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: '800' }}>
                            ⚠️ Overdue
                          </span>
                        );
                      }
                      if (isBooked) {
                        return (
                          <span style={{ background: '#eff6ff', color: '#2563eb', border: '1px solid #bfdbfe', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: '700' }}>
                            ✓ Booked
                          </span>
                        );
                      }
                      if (dDate) {
                        return (
                          <span style={{ background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: '700' }}>
                            📅 Dispatch: {dDate}
                          </span>
                        );
                      }
                      if (req.po_wamid) {
                        return (
                          <span style={{ background: '#fffbeb', color: '#d97706', border: '1px solid #fde68a', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: '700' }}>
                            ⏳ Awaiting Date
                          </span>
                        );
                      }
                      return null;
                    })()}
                    <span className={`status-badge ${req.status.toLowerCase().replace(/ /g, '')}`}>{req.status}</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export function OrderDetailsView({ state, navigateTo, goBack, requestId, addNotification, openModal, closeModal, setModalContent }) {
  const req = state.requests.find(r => r.id && String(r.id).trim() === String(requestId).trim());
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedFileName, setSelectedFileName] = useState("");
  const [proofFile, setProofFile] = useState(null);
  const [proofFileName, setProofFileName] = useState("");
  const [askingSupplier, setAskingSupplier] = useState(false);
  const [orderMessages, setOrderMessages] = useState([]);

  // Hooks must run unconditionally on every render (Rules of Hooks). Declaring
  // this useEffect after the early "not found" / "Pending" returns below caused
  // React to see a different number of hooks between renders whenever a Pending
  // order was opened, crashing the whole app to a blank screen. It now lives
  // above those early returns and guards its own logic internally instead.
  const hasEditPermission = !!req && (state.currentUser.role === 'Main Admin' || (state.currentUser.role === 'Sub Admin' && state.currentUser.permissions?.edit_orders));

    useEffect(() => {
    if (!requestId) return;
    let isMounted = true;
    apiService.getWhatsAppMessages(requestId)
      .then(rows => {
        if (isMounted && Array.isArray(rows)) setOrderMessages(rows);
      })
      .catch(() => {});

    // Requirement: Re-fetch order every 10 seconds while visible so supplier dispatch date updates automatically
    const pollOrder = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const fresh = await apiService.getRequests();
        if (isMounted && Array.isArray(fresh)) {
          state.setRequests(fresh);
        }
        const msgs = await apiService.getWhatsAppMessages(requestId);
        if (isMounted && Array.isArray(msgs)) {
          setOrderMessages(msgs);
        }
        if (state.setNotifications) {
          const freshNotifs = await apiService.getNotifications();
          if (isMounted && Array.isArray(freshNotifs)) {
            state.setNotifications(freshNotifs);
          }
        }
      } catch {}
    };

    const intervalId = setInterval(pollOrder, 10000);
    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [requestId]);

  // The dispatch date used to pop up automatically on every order without one,
  // covering the page and trapping Back. Suppliers now send it over WhatsApp, and
  // admins can still set it with the edit button on the dispatch date row.

  if (state.initialLoading) {
    return (
      <div style={{ padding: '20px' }}>
        <header className="app-header">
          <div className="header-left">
            <button className="back-btn" onClick={() => (goBack || navigateTo)('#live-orders')} style={{ cursor: 'pointer' }}>
              <Icons.Back />
            </button>
            <h1 style={{ fontSize: '18px' }}>Order details</h1>
          </div>
        </header>
        <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
          <p style={{ fontWeight: 600 }}>Loading order details...</p>
        </div>
      </div>
    );
  }

  if (!req) {
    return (
      <div style={{ padding: '20px' }}>
        <header className="app-header">
          <div className="header-left">
            <button className="back-btn" onClick={() => (goBack || navigateTo)('#live-orders')} style={{ cursor: 'pointer' }}>
              <Icons.Back />
            </button>
            <h1 style={{ fontSize: '18px' }}>Order details</h1>
          </div>
        </header>
        <div style={{ padding: '40px 20px', textAlign: 'center', background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '16px', boxShadow: 'var(--shadow-sm)', marginTop: '10px' }}>
          <Icons.Warning />
          <p style={{ fontWeight: 800, margin: '14px 0 6px 0', fontSize: '16px', color: 'var(--text-main)' }}>Request "{requestId}" Not Found</p>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '18px' }}>The requested order could not be found or has been removed.</p>
          <button className="btn-orange" onClick={() => (goBack || navigateTo)('#live-orders')} style={{ width: 'auto', padding: '10px 20px', fontSize: '12px', cursor: 'pointer' }}>
            Back to Orders
          </button>
        </div>
      </div>
    );
  }

  if (req.status === "Pending") {
    setTimeout(() => {
      navigateTo(`#requested-orders?id=${req.id}`);
    }, 0);
    return null;
  }

  // Rejected orders should redirect to Home page.
  // The order is available in Requested Orders for re-placement, but
  // after rejection we navigate to Home instead of directly into Requested Orders.
  if (req.status === "Rejected") {
    setTimeout(() => {
      navigateTo('#home');
    }, 0);
    return null;
  }

  const supplier = state.suppliers.find(s => s.id === req.supplierId) || { companyName: "Not Assigned" };
  const dateStr = new Date(req.date).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = new Date(req.date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const handleProofCamera = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      state.showToast("File Too Large", "Please choose a file smaller than 10 MB.", "success");
      return;
    }
    try {
      const data = await readFileForUpload(file);
      const name = file.name || `Proof_Camera_${Date.now()}.jpg`;
      setProofFile(data);
      setProofFileName(name);
      state.showToast("Proof Captured", "Camera image attached.", "success");
      renderVerifyReceivedModal(data, name);
    } catch (err) {
      state.showToast("Camera Error", "Failed to capture image.", "success");
    }
  };

  const handleProofGallery = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      state.showToast("File Too Large", "Please choose a file smaller than 10 MB.", "success");
      return;
    }
    try {
      const data = await readFileForUpload(file);
      setProofFile(data);
      setProofFileName(file.name);
      state.showToast("Proof Uploaded", `${file.name} attached.`, "success");
      renderVerifyReceivedModal(data, file.name);
    } catch (err) {
      state.showToast("Upload Error", "Failed to read image file.", "success");
    }
  };

  const getLogisticsStatus = (r) => {
    const sequence = ["No Response", "Acknowledged", "Booked", "Received"];
    if (sequence.includes(r.status)) return r.status;
    if (r.history) {
      for (let i = r.history.length - 1; i >= 0; i--) {
        if (sequence.includes(r.history[i].status)) {
          return r.history[i].status;
        }
      }
    }
    return "No Response";
  };

  const logisticsStatus = getLogisticsStatus(req);
  const trackingStages = ["Order Placed", "Acknowledged", "Booked", "Received"];

  const getExpectedDispatch = () => {
    if (req.expectedDispatchDate) {
      return req.expectedDispatchDate.split('T')[0];
    }
    if (req.dispatch_date) {
      return req.dispatch_date.split('T')[0];
    }
    const d = new Date(req.poDate || req.date);
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  };
  const expDateStr = getExpectedDispatch();

  let progressWidth = 0;
  if (logisticsStatus === "No Response") progressWidth = 0;
  else if (logisticsStatus === "Acknowledged") progressWidth = 33;
  else if (logisticsStatus === "Booked") progressWidth = 66;
  else if (logisticsStatus === "Received") progressWidth = 100;

  const getTimelineInfo = (statusName) => {
    if (statusName === "Order Placed" || statusName === "No Response") {
      const entry = req.history && req.history.slice().reverse().find(h => h.status === "No Response" || h.status === "Order Placed");
      if (entry && entry.updatedBy) {
        return {
          date: entry.timestamp,
          updatedBy: entry.updatedBy,
          userId: entry.userId
        };
      }
      const initEntry = req.history && req.history.find(h => h.status === "Pending");
      return {
        date: req.date || initEntry?.timestamp,
        updatedBy: req.employeeName || initEntry?.updatedBy || "Employee",
        userId: req.employeeId || initEntry?.userId
      };
    }
    const entry = req.history && req.history.slice().reverse().find(h => h.status === statusName);
    return entry && entry.updatedBy ? { date: entry.timestamp, updatedBy: entry.updatedBy, userId: entry.userId } : null;
  };

  const handleAskSupplier = async () => {
    if (askingSupplier) return;
    setAskingSupplier(true);
    try {
      const saved = await apiService.askSupplierAvailability(req.id);
      state.setRequests(state.requests.map(r => r.id === req.id ? saved : r));
      state.showToast("WhatsApp Sent", "Availability request sent to the supplier.", "success");
    } catch (err) {
      state.showToast("Could Not Send WhatsApp Message", err.message || "Please try again.", "success");
    } finally {
      setAskingSupplier(false);
    }
  };

  const handleStatusChange = async (newStatus, remarks = "", proofOfReceipt = null, proofOfReceiptName = "", lrData = null, lrName = "", newDispatchDate = null, storageLocation = "", storagePhoto = null, storagePhotoName = "") => {
    if (!newStatus) return;
    const prevStatus = req.status;

    let storedProof = null;
    let storedLr = null;
    let storedStoragePhoto = null;
    try {
      if (proofOfReceipt) storedProof = await apiService.storeFile(proofOfReceipt, proofOfReceiptName || "proof.jpg");
      if (lrData) storedLr = await apiService.storeFile(lrData, lrName || "lr-copy.pdf");
      if (storagePhoto) storedStoragePhoto = await apiService.storeFile(storagePhoto, storagePhotoName || "storage-photo.jpg");
    } catch (err) {
      state.showToast("Upload Failed", err.message || "Could not upload the file. Please try again.", "success");
      return false;
    }

    let remarksStr = `Field [Status] modified from "${prevStatus}" to "${newStatus}".`;
    if (newStatus === "Received" && proofOfReceiptName) {
      remarksStr += ` Field [Proof of Receipt] modified from "None" to "${proofOfReceiptName}".`;
    }
    if (newStatus === "Received" && storageLocation) {
      remarksStr += ` Material stored in: "${storageLocation.trim()}".`;
    }
    if (newStatus === "Received" && storedStoragePhoto) {
      remarksStr += ` Storage photo attached.`;
    }
    if (remarks) {
      remarksStr += ` Remarks: ${remarks}`;
    }

    const updatedHistory = [...(req.history || []), {
      status: newStatus,
      userId: state.currentUser?.id,
      updatedBy: state.currentUser?.name || "User",
      role: state.currentUser?.role || "Staff",
      timestamp: new Date().toISOString(),
      remarks: remarksStr,
      ...(storageLocation ? { storageLocation: storageLocation.trim() } : {})
    }];

    const updatedReq = {
      ...req,
      status: newStatus,
      history: updatedHistory,
      proofOfReceipt: storedProof || req.proofOfReceipt || null,
      proofOfReceiptName: proofOfReceiptName || req.proofOfReceiptName || "",
      lrCopy: storedLr || req.lrCopy || null,
      lrFileName: lrName || req.lrFileName || "",
      expectedDispatchDate: newDispatchDate || req.expectedDispatchDate || null,
      ...(newStatus === "Received" ? {
        storageLocation: (storageLocation || req.storageLocation || "").trim(),
        materialStoredIn: (storageLocation || req.materialStoredIn || "").trim(),
        storagePhoto: storedStoragePhoto || req.storagePhoto || null,
        storagePhotoName: storedStoragePhoto ? (storagePhotoName || "storage-photo.jpg") : (req.storagePhotoName || ""),
        actualDeliveryDate: req.status === "Received" && req.actualDeliveryDate ? req.actualDeliveryDate : new Date().toISOString()
      } : {})
    };

    if (newStatus === "Received") {
      // Keep the first delivery date if the order is marked Received again,
      // so it doesn't jump around in Order History.
      updatedReq.actualDeliveryDate = req.status === "Received" && req.actualDeliveryDate ? req.actualDeliveryDate : new Date().toISOString();
    }

    if (newStatus === "Rejected") {
      // Same order entity goes to Rejected Orders AND back to Requested Orders
      // (status "Rejected"), where it can be placed with another supplier.
      updatedReq.wasRejected = true;
      updatedReq.rejectedFrom = "LiveOrders";
      updatedReq.rejections = [...(req.rejections || []), buildRejectionRecord(req, state.suppliers.find(s => s.id === req.supplierId), state.currentUser, remarks || "Rejected")];
    }

    let saved;
    try {
      saved = await apiService.updateRequest(requestId, updatedReq);
    } catch (err) {
      state.showToast("Could Not Update Status", err.message || "The change was not saved. Please try again.", "success");
      return false;
    }
    state.setRequests(prev => prev.map(r => r.id === requestId ? saved : r));

    state.logEvent(newStatus === "Rejected" ? "Rejected Live Order" : "Status Changed Manually", prevStatus, newStatus, remarksStr);
    addNotification("Status Updated", `Order ${req.poNumber || requestId} status updated to ${newStatus}.`, "Both");

    let eventKey = "request.updated";
    if (newStatus === "Booked") eventKey = "request.transit";
    else if (newStatus === "Received") eventKey = "request.delivered";
    else if (newStatus === "Rejected") eventKey = "request.rejected";

    state.triggerWebhook(eventKey, saved);
    return true;
  };

  // Requirement 3 & 4: Status Transition Handler
  const promptStatusChangeModal = (targetStatus) => {
    if (!targetStatus || targetStatus === req.status) return;

    const sequence = ["No Response", "Acknowledged", "Booked", "Received"];
    let currentStatusName = req.status;

    if (currentStatusName === "Order Placed") currentStatusName = "No Response";
    if (currentStatusName === "Delayed") {
      const lastValid = req.history?.slice().reverse().find(h => sequence.includes(h.status));
      currentStatusName = lastValid ? lastValid.status : "No Response";
    }

    const currentIdx = sequence.indexOf(currentStatusName);
    const targetIdx = sequence.indexOf(targetStatus);

    const isMovingForward = targetIdx > currentIdx && targetStatus !== "Rejected";
    const isRejected = targetStatus === "Rejected";

    // Force Material Stored In for transition to Received
    if (targetStatus === "Received") {
      renderMaterialStoredInModal();
      return;
    }

    // Moving Forward in sequence -> smooth 1-click workflow without confirmation modal
    if (isMovingForward && !isRejected) {
      handleStatusChange(targetStatus);
      return;
    }

    // Rolling back or Rejected status requires confirmation modal
    let remarks = "";
    let tempLrFile = req.lrCopy || null;
    let tempLrFileName = req.lrFileName || "";

    const renderModalBody = (err = "") => {
      return (
        <div style={{ textAlign: 'left', fontFamily: 'var(--font-family)' }}>
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px', marginBottom: '16px' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>
              {isRejected ? 'Confirm Order Rejection' : 'Confirm Workflow Rollback'}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '15px', fontWeight: '800' }}>
              <span style={{ color: 'var(--text-muted)' }}>{req.status}</span>
              <span style={{ color: 'var(--primary-orange)' }}>&rarr;</span>
              <span style={{ color: isRejected ? 'var(--status-red)' : 'var(--text-main)', textDecoration: 'underline' }}>{targetStatus}</span>
            </div>
          </div>

          {/* Requirement 4: Display Supplier Name for Rejected status */}
          {isRejected && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '10px 14px', marginBottom: '16px', fontSize: '13px', color: '#991b1b' }}>
              <b>Supplier Name:</b> {supplier.companyName || req.suggestedSupplier || "Not Assigned"}
            </div>
          )}

          {err && (
            <div style={{ background: '#fef2f2', border: '1.5px solid #fecaca', color: '#b91c1c', padding: '10px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', marginBottom: '14px' }}>
              ⚠️ {err}
            </div>
          )}

          {/* Optional LR Copy upload (without "(Optional)" label text) */}
          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label>LR (Lorry Receipt) Document</label>
            {tempLrFile ? (
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '10px 14px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#16a34a' }}>✓ LR Attached {tempLrFileName ? `(${tempLrFileName})` : ''}</span>
                <label style={{ fontSize: '11px', color: 'var(--primary-orange)', cursor: 'pointer', fontWeight: 'bold', textDecoration: 'underline' }}>
                  Change File
                  <input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,image/*" style={{ display: 'none' }} onChange={(e) => {
                    const file = e.target.files[0];
                    if (!file) return;
                    readFileForUpload(file).then((data) => {
                      tempLrFile = data;
                      tempLrFileName = file.name;
                      setModalContent(renderModalBody(""));
                    }).catch(() => state.showToast("Upload Error", "Could not read the file. Please try again.", "success"));
                  }} />
                </label>
              </div>
            ) : (
              <div>
                <label className="lr-upload-box" style={{ margin: 0, padding: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Attach LR Document</span>
                  <span className="badge-view-lr">Upload File</span>
                  <input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,image/*" style={{ display: 'none' }} onChange={(e) => {
                    const file = e.target.files[0];
                    if (!file) return;
                    readFileForUpload(file).then((data) => {
                      tempLrFile = data;
                      tempLrFileName = file.name;
                      setModalContent(renderModalBody(""));
                    }).catch(() => state.showToast("Upload Error", "Could not read the file. Please try again.", "success"));
                  }} />
                </label>
              </div>
            )}
          </div>

          {/* Mandatory Remarks Field for Rollback & Rejection */}
          <div className="form-group" style={{ marginBottom: '20px' }}>
            <label>Remarks <span style={{ color: 'var(--status-red)' }}>*</span></label>
            <textarea 
              className="form-control" 
              rows="3" 
              placeholder={isRejected ? "Enter mandatory rejection remarks..." : "Enter mandatory rollback remarks..."} 
              onChange={e => { remarks = e.target.value; }} 
              style={{ cursor: 'text' }}
              autoFocus
            ></textarea>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
            <button 
              type="button"
              className="btn-dark" 
              style={{ flex: 1, backgroundColor: '#4B5563', marginBottom: 0, padding: '10px 16px', height: '42px', fontSize: '13px', borderRadius: '8px', cursor: 'pointer' }} 
              onClick={closeModal}
            >
              Cancel
            </button>
            <button 
              type="button"
              className={isRejected ? "btn-dark" : "btn-orange"} 
              style={{ flex: 1.5, marginBottom: 0, padding: '10px 16px', height: '42px', fontSize: '13px', borderRadius: '8px', cursor: 'pointer', backgroundColor: isRejected ? 'var(--status-red)' : undefined }}
              onClick={async () => {
                if (!remarks || !remarks.trim()) {
                  setModalContent(renderModalBody("Remarks are required to proceed."));
                  return;
                }

                // Only leave this screen once the change is actually saved;
                // on failure the modal stays open with the error.
                const ok = await handleStatusChange(targetStatus, remarks.trim(), null, "", tempLrFile, tempLrFileName);
                if (!ok) {
                  setModalContent(renderModalBody("The change could not be saved. Please try again."));
                  return;
                }
                closeModal();
                if (isRejected) {
                  state.showToast("Order Rejected", "Moved to Rejected Orders and returned to Requested Orders for another supplier.", "success");
                  navigateTo('#home');
                }
              }}
            >
              {isRejected ? "Confirm Reject" : "Confirm Rollback"}
            </button>
          </div>
        </div>
      );
    };

    setModalContent(renderModalBody(""), isRejected ? "Confirm Order Rejection" : "Confirm Status Rollback");
    openModal();
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const allowedExtensions = ["pdf", "xls", "xlsx", "doc", "docx", "jpg", "jpeg", "png"];
    const fileExt = file.name.split('.').pop().toLowerCase();
    if (!allowedExtensions.includes(fileExt)) {
      state.showToast("Security Alert", "Unauthorized file type. Only PDF, Word, Excel, and image formats are allowed.", "success");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      state.showToast("File Too Large", "Please choose a file smaller than 10 MB.", "success");
      e.target.value = "";
      return;
    }

    setSelectedFile(file);
    setSelectedFileName(file.name);
  };

  const handleUploadSubmit = async () => {
    if (!selectedFile) return;

    let lrData;
    try {
      lrData = await readFileForUpload(selectedFile);
    } catch (err) {
      state.showToast("Upload Failed", "Could not read the file. Please try again.", "success");
      return;
    }

    let lrRef;
    try {
      lrRef = await apiService.storeFile(lrData, selectedFileName);
    } catch (err) {
      state.showToast("Upload Failed", err.message || "Could not upload the file. Please try again.", "success");
      return;
    }
    const remarksStr = `Field [Status] modified from "${req.status}" to "Booked". Field [LR Copy] modified from "None" to "${selectedFileName}".`;
    const updatedHistory = [...req.history, {
      status: "Booked",
      updatedBy: state.currentUser.name,
      role: state.currentUser.role,
      timestamp: new Date().toISOString(),
      remarks: remarksStr
    }];

    const updatedReq = {
      ...req,
      status: "Booked",
      lrCopy: lrRef,
      lrFileName: selectedFileName,
      history: updatedHistory
    };

    const saved = await apiService.updateRequest(requestId, updatedReq);
    state.setRequests(state.requests.map(r => r.id === requestId ? saved : r));

    state.logEvent("Uploaded LR Consignment", req.status, "Booked", remarksStr);
    addNotification("Order Booked", `LR Copy ${selectedFileName} has been uploaded. Status is now Booked.`, "Both");
    state.triggerWebhook("status.changed", saved);

    setSelectedFile(null);
    setSelectedFileName("");
  };

  const handleViewLr = async () => {
    if (!req.lrCopy) return;
    let src;
    try {
      src = await apiService.resolveFileUrl(req.lrCopy);
    } catch (err) {
      state.showToast("Could Not Open File", err.message || "Please try again.", "success");
      return;
    }
    setModalContent(
      <div style={{ textAlign: 'center' }}>
        {looksLikeImage(req.lrCopy) ? (
          <img src={src} style={{ maxWidth: '100%', borderRadius: '8px', border: '1px solid var(--border-color)' }} alt="LR Copy" />
        ) : (
          <iframe src={src} style={{ width: '100%', height: '350px', border: 'none' }} title="LR Document"></iframe>
        )}
      </div>,
      "LR Consignment Preview"
    );
    openModal();
  };

  const renderMaterialStoredInModal = () => {
    let locationInput = "";
    let remarksInput = "";
    // Optional photo of where the material is stored.
    let photoData = null;
    let photoName = "";
    let photoBusy = false;

    const handleStoragePhoto = async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = ""; // allow picking the same file again
      if (!file) return;
      if (file.size > MAX_UPLOAD_BYTES) {
        state.showToast("File Too Large", "Please choose a photo smaller than 10 MB.", "success");
        return;
      }
      photoBusy = true;
      updateModal();
      try {
        photoData = await readFileForUpload(file);
        photoName = file.name || `Storage_${Date.now()}.jpg`;
      } catch {
        state.showToast("Photo Error", "Could not read that photo. Please try again.", "success");
      }
      photoBusy = false;
      updateModal();
    };

    const updateModal = (err = "") => {
      setModalContent(
        <div style={{ textAlign: 'left', fontFamily: 'var(--font-family)' }}>
          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '13px', fontWeight: '700', display: 'block', marginBottom: '6px', color: 'var(--text-main)' }}>
              Material stored in <span style={{ color: 'var(--status-red)' }}>*</span>
            </label>
            <input 
              type="text" 
              className="form-control" 
              placeholder="e.g. Office, Store, Workshop" 
              defaultValue={locationInput}
              onChange={e => {
                locationInput = e.target.value;
                if (err) updateModal("");
              }}
              autoFocus
              style={{ cursor: 'text', fontWeight: '400', border: err ? '1.5px solid var(--status-red)' : undefined }}
            />
            {err && (
              <div style={{ color: 'var(--status-red)', fontSize: '12px', fontWeight: '600', marginTop: '6px' }}>
                {err}
              </div>
            )}
          </div>

          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label style={{ fontSize: '13px', fontWeight: '700', display: 'block', marginBottom: '6px', color: 'var(--text-main)' }}>
              Photo of storage place <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-muted)' }}>(optional)</span>
            </label>
            {photoData ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <img src={photoData} alt="Storage place" style={{ width: '72px', height: '72px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--border-color)' }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--primary-orange)', cursor: 'pointer' }}>
                    Change photo
                    <input type="file" accept="image/*" onChange={handleStoragePhoto} style={{ display: 'none' }} />
                  </label>
                  <button type="button" onClick={() => { photoData = null; photoName = ""; updateModal(); }}
                    style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', fontSize: '12px', fontWeight: '700', color: 'var(--status-red)', cursor: 'pointer' }}>
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <label style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                border: '1.5px dashed var(--border-color)', borderRadius: '8px', padding: '12px',
                fontSize: '13px', fontWeight: '700', color: 'var(--text-main)', cursor: photoBusy ? 'default' : 'pointer', opacity: photoBusy ? 0.6 : 1
              }}>
                <Icons.Upload size={16} />
                {photoBusy ? 'Adding photo...' : 'Take or choose a photo'}
                <input type="file" accept="image/*" disabled={photoBusy} onChange={handleStoragePhoto} style={{ display: 'none' }} />
              </label>
            )}
          </div>

          <div className="form-group" style={{ marginBottom: '20px' }}>
            <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-main)', display: 'block', marginBottom: '6px' }}>
              Verification Remarks
            </label>
            <textarea 
              className="form-control" 
              rows="3"
              placeholder="Enter remarks if required" 
              defaultValue={remarksInput}
              onChange={e => { remarksInput = e.target.value; }} 
              style={{ cursor: 'text', fontWeight: '400', resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
            <button 
              type="button" 
              onClick={closeModal}
              style={{
                flex: 1,
                backgroundColor: '#f3f4f6',
                color: '#374151',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                padding: '10px 16px',
                fontSize: '13px',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
            <button 
              type="button" 
              className="btn-orange" 
              onClick={() => {
                const trimmedLoc = (locationInput || "").trim();
                if (photoBusy) return;
                if (!trimmedLoc) {
                  updateModal("Storage location is required.");
                  return;
                }
                closeModal();
                handleStatusChange(
                  "Received",
                  (remarksInput || "").trim(),
                  null,
                  "",
                  null,
                  "",
                  null,
                  trimmedLoc,
                  photoData,
                  photoName
                );
              }}
              style={{ flex: 1, cursor: 'pointer', padding: '10px 16px', fontSize: '13px', fontWeight: '700' }}
            >
              Confirm Received
            </button>
          </div>
        </div>,
        "Material stored in"
      );
    };

    updateModal();
    openModal();
  };

  const handleVerifyReceived = () => {
    setProofFile(null);
    setProofFileName("");
    renderMaterialStoredInModal();
  };

  // Requirement 9: Edit Expected Dispatch Date (Date only YYYY-MM-DD)
  const handleEditDispatchDate = () => {
    const currentVal = expDateStr;
    let selectedDate = currentVal;
    
    setModalContent(
      <div style={{ textAlign: 'left' }}>
        <p style={{ fontSize: '13px', marginBottom: '16px' }}>
          Update the <b>Expected Dispatch Date</b> for order <b>{req.poNumber || req.id}</b>:
        </p>
        <div className="form-group" style={{ marginBottom: '16px' }}>
          <label>Expected Dispatch Date (YYYY-MM-DD)</label>
          <input 
            type="date" 
            className="form-control" 
            defaultValue={currentVal}
            onChange={e => { selectedDate = e.target.value; }}
            style={{ cursor: 'text' }}
          />
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            className="btn-dark" 
            style={{ flex: 1, backgroundColor: '#4B5563', marginBottom: 0, cursor: 'pointer' }} 
            onClick={closeModal}
          >
            Cancel
          </button>
          <button 
            className="btn-orange" 
            style={{ flex: 1.5, cursor: 'pointer' }}
            onClick={async () => {
              if (!selectedDate) {
                state.showToast("Validation Error", "Please select a valid date.", "success");
                return;
              }
              
              const oldDateStr = expDateStr;
              const newDateStr = selectedDate;
              
              try {
                const todayStr = new Date().toISOString().split('T')[0];
                let nextStatus = req.status;
                
                if (newDateStr < todayStr) {
                  if (req.status !== "Booked" && req.status !== "Received" && req.status !== "Rejected") {
                    nextStatus = "Delayed";
                  }
                } else {
                  if (req.status === "Delayed") {
                    nextStatus = getRevertStatus(req);
                  }
                }
                
                const historyEntry = {
                  status: nextStatus,
                  updatedBy: state.currentUser.name,
                  role: state.currentUser.role,
                  timestamp: new Date().toISOString(),
                  remarks: `Changed Expected Dispatch Date from ${oldDateStr} to ${newDateStr}.`
                };
                
                const updatedReq = {
                  ...req,
                  expectedDispatchDate: newDateStr,
                  dispatch_date: newDateStr,
                  status: nextStatus,
                  history: [...(req.history || []), historyEntry]
                };

                const saved = await apiService.updateRequest(req.id, updatedReq);
                // This dialog was built when it opened, so update from the latest
                // list (prev), not the copy it captured then.
                state.setRequests(prev => (prev || []).map(r => r.id === req.id ? (saved || updatedReq) : r));
                
                state.logEvent(
                  "Changed Expected Dispatch Date",
                  oldDateStr,
                  newDateStr,
                  `${state.currentUser.name} (${state.currentUser.role}) changed Expected Dispatch Date from ${oldDateStr} to ${newDateStr}`
                );
                
                state.showToast("Success", "Expected Dispatch Date updated successfully.", "success");
                closeModal();
              } catch (err) {
                state.showToast("Error", err.message || "Failed to save date.", "success");
              }
            }}
          >
            Save Changes
          </button>
        </div>
      </div>,
      "Edit Expected Dispatch"
    );
    openModal();
  };

  return (
    <div>
      <header className="app-header">
        <div className="header-left">
          <button className="back-btn" onClick={() => (goBack || navigateTo)('#live-orders')} style={{ cursor: 'pointer' }}>
            <Icons.Back />
          </button>
          <h1 style={{ fontSize: '18px' }}>Order details</h1>
        </div>
        {req.status === "No Response" && (
          <button
            onClick={() => navigateTo(`#create-request?clone=${req.id}`)}
            style={{
              backgroundColor: 'var(--primary-orange)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              padding: '6px 12px',
              fontSize: '11px',
              fontWeight: '800',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              boxShadow: 'var(--shadow-sm)',
              transition: 'all 0.2s',
              marginRight: '8px',
              height: '28px',
              lineHeight: '1',
              boxSizing: 'border-box'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#d36c28'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--primary-orange)'}
          >
            Recent Order
          </button>
        )}
      </header>

      <div style={{ paddingTop: '10px' }}>

        {/* Banner: Dispatch date not selected, call supplier */}
        {(req.needs_call === 1 || req.needs_call === '1') && (
          <div style={{
            background: '#fff1f2',
            border: '2px solid #ef4444',
            borderRadius: '16px',
            padding: '16px 20px',
            marginBottom: '20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '26px' }}>📞</span>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: '900', color: '#b91c1c', fontSize: '15px' }}>
                  Dispatch date not selected, call the supplier
                </div>
                <div style={{ fontSize: '12px', color: '#7f1d1d', marginTop: '2px' }}>
                  The supplier has not selected a dispatch date after multiple reminders.
                </div>
              </div>
            </div>
            {supplier?.whatsappNumber || supplier?.phoneNumber || req.suggestedSupplierPhone ? (
              <a
                href={'tel:' + (supplier.whatsappNumber || supplier.phoneNumber || req.suggestedSupplierPhone)}
                style={{
                  background: '#dc2626',
                  color: '#ffffff',
                  padding: '10px 18px',
                  borderRadius: '8px',
                  fontWeight: '800',
                  fontSize: '13px',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                Call Supplier ({supplier.whatsappNumber || supplier.phoneNumber || req.suggestedSupplierPhone})
              </a>
            ) : null}
          </div>
        )}

        {(() => {
          const statusColors = {
            "Pending": "#E67E22",
            "No Response": "#FC0000",
            "Acknowledged": "#F28C28",
            "Booked": "#2563EB",
            "Received": "#22C55E",
            "Delayed": "#F3C82A"
          };
          const currentStatusBg = statusColors[req.status] || 'var(--dark-charcoal)';
          const currentStatusText = req.status === "Delayed" ? '#000000' : '#ffffff';
          const labelColor = req.status === "Delayed" ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.8)';

          return (
            /* Requirement 2: High contrast, prominent current status card header */
            <div style={{ 
              background: currentStatusBg, 
              color: currentStatusText, 
              borderRadius: '16px', 
              padding: '18px 20px', 
              marginBottom: '20px', 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center', 
              boxShadow: `0 6px 20px ${currentStatusBg}40`,
              border: req.status === "Delayed" ? '2px solid #D97706' : 'none',
              transition: 'all 0.3s ease'
            }}>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: labelColor, letterSpacing: '0.8px' }}>Current Order Status</div>
                <div style={{ fontSize: '22px', fontWeight: '900', marginTop: '2px', color: currentStatusText, letterSpacing: '0.3px' }}>{req.status}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px' }}>
                  <div style={{ fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', color: labelColor, letterSpacing: '0.8px' }}>Expected Dispatch</div>
                  {hasEditPermission && (
                    <button 
                      onClick={handleEditDispatchDate} 
                      style={{ background: 'none', border: 'none', color: currentStatusText, cursor: 'pointer', padding: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      title="Edit Expected Dispatch Date"
                    >
                      <Icons.Edit size={13} />
                    </button>
                  )}
                </div>
                <div style={{ fontSize: '16px', fontWeight: '900', marginTop: '2px', color: currentStatusText }}>{expDateStr}</div>
              </div>
            </div>
          );
        })()}

        {/* Material Stored In Display for Received Orders */}
        {(req.status === "Received" || req.storageLocation || req.materialStoredIn) && (req.storageLocation || req.materialStoredIn) && (
          <div style={{ 
            background: '#f0fdf4', 
            border: '1.5px solid #86efac', 
            borderRadius: '16px', 
            padding: '16px 20px', 
            marginBottom: '20px', 
            textAlign: 'left', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '12px',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <span style={{ fontSize: '24px' }}>📦</span>
            <div>
              <div style={{ fontSize: '11px', fontWeight: '800', color: '#166534', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                Storage Location
              </div>
              <div style={{ fontSize: '16px', fontWeight: '900', color: '#14532d', marginTop: '2px' }}>
                Material stored in: <span style={{ color: 'var(--primary-orange)' }}>{req.storageLocation || req.materialStoredIn}</span>
              </div>
            </div>
            {req.storagePhoto && (
              <button
                type="button"
                onClick={() => { setModalContent(<StoredImage value={req.storagePhoto} style={{ maxWidth: '100%', borderRadius: '8px' }} alt="Storage place" />, "Storage Photo"); openModal(); }}
                title="View storage photo"
                style={{ marginLeft: 'auto', padding: 0, border: 'none', background: 'none', cursor: 'pointer', flexShrink: 0 }}
              >
                <StoredImage value={req.storagePhoto} style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #86efac' }} alt="Storage place" />
              </button>
            )}
          </div>
        )}

        

        {/* Purchase Order (PO) Details & Quick Access */}
        {(req.poNumber || req.supplierId || req.status !== "Pending") && (
          <div style={{
            background: 'var(--card-bg)',
            border: '1px solid var(--border-color)',
            borderRadius: '16px',
            padding: '16px 20px',
            marginBottom: '20px',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px'
          }}>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>
                PO Number: <b style={{ color: 'var(--primary-orange)' }}>{req.poNumber || "Generated PO"}</b>
              </div>
              <div style={{ fontSize: '13px', color: 'var(--text-main)', fontWeight: '700', marginTop: '2px' }}>
                Supplier: {supplier.companyName || req.suggestedSupplier || "Assigned Supplier"}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <div><b>Bill To:</b> {req.billTo || BILL_TO_OPTIONS[0]} &nbsp;|&nbsp; <b>Ship To:</b> {req.shipTo || req.billTo || BILL_TO_OPTIONS[0]}</div>
                {req.transportMode && <div><b>Mode of Transport:</b> <span style={{ fontWeight: '800', color: 'var(--primary-orange)' }}>{req.transportMode}</span></div>}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                onClick={() => navigateTo('#view-chat?id=' + req.id)}
                style={{
                  backgroundColor: '#25D366',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '8px 14px',
                  fontSize: '12px',
                  fontWeight: '800',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  boxShadow: 'var(--shadow-sm)'
                }}
              >
                View Chat
              </button>
              <button
                onClick={() => navigateTo('#po-preview?id=' + req.id)}
                style={{
                  backgroundColor: 'var(--primary-orange)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '8px 16px',
                  fontSize: '12px',
                  fontWeight: '800',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: 'var(--shadow-sm)'
                }}
              >
                📄 View Purchase Order (PO)
              </button>
            </div>
          </div>
        )}

        {/* Requirement 2: Visual hierarchy for stage indicator - Active status clearly highlighted, others slightly dimmed */}
        <div className="timeline-container" style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '20px', marginBottom: '20px', boxShadow: 'var(--shadow-sm)' }}>
          <div className="timeline">
            {(() => {
              const trackingStageColors = {
                "Order Placed": "#FC0000",
                "Acknowledged": "#F28C28",
                "Booked": "#2563EB",
                "Received": "#22C55E"
              };
              
              return (
                <>
                  <div style={{ position: 'absolute', top: '15px', left: '20px', right: '20px', height: '4px', zIndex: 2 }}>
                    <div style={{ width: `${progressWidth}%`, height: '100%', backgroundColor: '#6B7280', transition: 'width 0.4s ease' }}></div>
                  </div>
                  {trackingStages.map((stage, idx) => {
                    const mappedStatus = stage === "Order Placed" ? "No Response" : stage;
                    const isActive = stage === (logisticsStatus === "No Response" ? "Order Placed" : logisticsStatus);
                    const isCompleted = trackingStages.indexOf(logisticsStatus === "No Response" ? "Order Placed" : logisticsStatus) >= idx;
                    const stageColor = trackingStageColors[stage] || "var(--status-green)";
                    const info = getTimelineInfo(mappedStatus);
                    
                    return (
                      <div 
                        key={stage} 
                        className={`timeline-step ${isActive ? 'active' : isCompleted ? 'completed' : 'future'}`}
                        style={{ 
                          opacity: 1,
                          transform: isActive ? 'scale(1.04)' : 'none',
                          transition: 'all 0.3s ease'
                        }}
                      >
                        <div 
                          className="timeline-dot"
                          style={{
                            backgroundColor: isCompleted ? stageColor : '#F3F4F6',
                            borderColor: isCompleted ? stageColor : '#9CA3AF',
                            color: isCompleted ? '#ffffff' : '#374151',
                            fontWeight: '800',
                            boxShadow: isActive ? `0 0 0 5px ${stageColor}40, 0 4px 14px ${stageColor}44` : 'none',
                            width: isActive ? '28px' : '24px',
                            height: isActive ? '28px' : '24px'
                          }}
                        >
                          {isCompleted ? <Icons.Check style={{ width: '12px', height: '12px' }} /> : idx + 1}
                        </div>
                        <div 
                          className="timeline-label"
                          style={{
                            fontWeight: isActive ? '900' : '700',
                            color: isActive ? 'var(--text-main)' : isCompleted ? 'var(--text-main)' : '#374151',
                            fontSize: isActive ? '12px' : '11px',
                            textAlign: 'center'
                          }}
                        >
                          {stage}
                        </div>
                        {isCompleted && info?.updatedBy && (
                          <div 
                            style={{ 
                              fontSize: '10px', 
                              fontWeight: '600', 
                              color: 'var(--text-muted)', 
                              marginTop: '2px', 
                              textAlign: 'center',
                              lineHeight: '1.2' 
                            }}
                          >
                            by {info.updatedBy}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </>
              );
            })()}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '800', textAlign: 'left', color: 'var(--text-main)' }}>Supplier: {supplier.companyName}</h3>
        </div>

        {req.poNumber && <div style={{ fontSize: '12px', marginBottom: '14px', textAlign: 'left' }}><b>PO Ref:</b> {req.poNumber} ({new Date(req.poDate).toLocaleDateString('en-GB')})</div>}

        {req.proofOfReceipt && (
          <div style={{ background: '#f0fdf4', border: '1.5px solid #dcfce7', borderRadius: '12px', padding: '16px', marginBottom: '20px', textAlign: 'left' }}>
            <div style={{ fontWeight: '850', color: 'var(--status-green)', fontSize: '12px', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.5px' }}>
              ✓ Proof of Receipt Attached:
            </div>
            <StoredImage value={req.proofOfReceipt} style={{ maxWidth: '100%', maxHeight: '180px', borderRadius: '8px', border: '1px solid var(--border-color)', objectFit: 'contain' }} alt="Proof of Receipt" />
          </div>
        )}

        {/* Display Uploaded LR Document (Requirement 4) */}
        {req.lrCopy ? (
          <div className="lr-upload-box" style={{ borderStyle: 'solid', backgroundColor: '#f0fdf4', borderColor: 'var(--status-green)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={handleViewLr}>
            <div className="lr-text-primary" style={{ color: 'var(--status-green)' }}>
              ✓ LR Copy Attached {req.lrFileName ? `(${req.lrFileName})` : ''}
            </div>
            <span className="badge-view-lr" style={{ backgroundColor: 'var(--status-green)' }}>View LR</span>
          </div>
        ) : (
          <div style={{ marginBottom: '14px' }}>
            <label className="lr-upload-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', margin: 0 }}>
              <div className="lr-text-primary">
                {selectedFileName ? `Selected: ${selectedFileName}` : "Upload LR Copy"}
              </div>
              <input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,image/*" onChange={handleFileSelect} style={{ display: 'none' }} />
              <span className="badge-view-lr">Select File</span>
            </label>
            {selectedFile && (
              <button 
                onClick={handleUploadSubmit} 
                className="btn-orange" 
                style={{ marginTop: '8px', padding: '8px 16px', fontSize: '12px', width: 'auto', cursor: 'pointer' }}
              >
                Upload LR Document
              </button>
            )}
          </div>
        )}

        {/* Requirement 1: Light-themed Logistics Timeline section */}
        <div className="logistics-timeline-card" style={{ 
          background: 'var(--card-bg)', 
          color: 'var(--text-main)', 
          borderRadius: '16px', 
          padding: '20px', 
          marginBottom: '20px', 
          textAlign: 'left',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <h4 style={{ fontSize: '13px', fontWeight: '800', marginBottom: '18px', textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--primary-orange)' }}>
            Logistics timeline
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', position: 'relative', paddingLeft: '24px', borderLeft: '2px solid #E5E7EB', marginLeft: '12px' }}>
            {[
              { label: "Order Placed", status: "No Response" },
              { label: "Acknowledged", status: "Acknowledged" },
              { label: "Booked", status: "Booked" },
              { label: "Received", status: "Received" }
            ].map((stage, idx) => {
              const stageSequence = ["No Response", "Acknowledged", "Booked", "Received"];
              const currentStageIdx = stageSequence.indexOf(logisticsStatus);
              const info = getTimelineInfo(stage.status);
              const isCompleted = idx <= currentStageIdx && !!info;
              const isCurrent = logisticsStatus === stage.status;
              
              const stageColors = {
                "No Response": "#FC0000",
                "Acknowledged": "#F28C28",
                "Booked": "#2563EB",
                "Received": "#22C55E"
              };
              const dotColor = stageColors[stage.status] || "var(--status-green)";
              
              return (
                <div 
                  key={idx} 
                  style={{ 
                    position: 'relative', 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    padding: '12px 16px', 
                    borderRadius: '10px',
                    background: isCurrent ? 'rgba(242,140,40,0.08)' : isCompleted ? '#f8fafc' : 'transparent',
                    border: isCurrent ? '1.5px solid var(--primary-orange)' : '1px solid #E5E7EB',
                    boxShadow: isCurrent ? '0 2px 8px rgba(242,140,40,0.12)' : 'none',
                    boxSizing: 'border-box'
                  }}
                >
                  <div style={{ 
                    position: 'absolute', 
                    left: '-35px', 
                    top: '50%', 
                    transform: 'translateY(-50%)',
                    width: '20px', 
                    height: '20px', 
                    borderRadius: '50%', 
                    backgroundColor: isCompleted ? dotColor : '#D1D5DB', 
                    color: 'white', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    border: isCurrent ? `3.5px solid ${dotColor}` : '3px solid #ffffff',
                    boxShadow: isCurrent ? `0 0 8px ${dotColor}55` : 'none',
                    zIndex: 2
                  }}>
                    {isCompleted ? <Icons.Check style={{ width: '10px', height: '10px' }} /> : <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#ffffff' }}></div>}
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', textAlign: 'left' }}>
                    <span style={{ fontWeight: isCurrent || isCompleted ? '800' : '600', fontSize: '14px', color: isCompleted || isCurrent ? 'var(--text-main)' : 'var(--text-muted)' }}>
                      {stage.label}
                    </span>
                    {isCompleted && (
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        Updated by: <b style={{ color: 'var(--text-main)' }}>{info.updatedBy}</b>
                      </span>
                    )}
                    {isCompleted && stage.status === "Received" && (req.storageLocation || req.materialStoredIn) && (
                      <span style={{ fontSize: '11px', color: '#15803d', fontWeight: '700', marginTop: '2px' }}>
                        Material stored in: <b>{req.storageLocation || req.materialStoredIn}</b>
                      </span>
                    )}
                  </div>

                  {isCompleted && (
                    <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                      <span style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-main)' }}>
                        {new Date(info.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                      </span>
                      <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {new Date(info.date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Order Products & Details (Multiple Products Support) */}
        {(() => {
          const items = (req.items && req.items.length > 0)
            ? req.items
            : [{ productName: req.productName, qty: req.qty, units: req.units, description: req.description }];

          return (
            <div style={{ marginTop: '20px', marginBottom: '20px', textAlign: 'left' }}>
              <label style={{ fontSize: '13px', fontWeight: '800', marginBottom: '10px', display: 'block', color: 'var(--text-main)' }}>
                Order Items ({items.length})
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {items.map((it, idx) => (
                  <div 
                    key={idx} 
                    style={{ 
                      background: 'var(--card-bg)', 
                      border: '1px solid var(--border-color)', 
                      borderRadius: '12px', 
                      padding: '14px 16px',
                      boxShadow: 'var(--shadow-sm)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <span style={{ 
                        background: '#ffedd5', 
                        color: 'var(--primary-orange)', 
                        fontWeight: '800', 
                        fontSize: '11px', 
                        padding: '2px 8px', 
                        borderRadius: '6px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.4px'
                      }}>
                        Item {idx + 1}
                      </span>
                      <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-muted)' }}>
                        {it.qty} {it.units}
                      </span>
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '4px' }}>
                      {it.productName}
                    </div>
                    {it.description && (
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.5', marginTop: '6px', background: '#f8fafc', padding: '8px 10px', borderRadius: '6px', border: '1px solid #e2e8f0', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                        <b>Description:</b><MultilineText text={it.description} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {req.status === "Booked" && (
          <button className="btn-orange" onClick={handleVerifyReceived} style={{ marginTop: '16px', cursor: 'pointer', width: '100%' }}>
            Verify & Mark Received
          </button>
        )}

        {/* Requirements 2, 3, 4: Status Change Dropdown triggers confirmation modal */}
        {hasEditPermission && (
          <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Change status</label>
              <select 
                className="form-control" 
                onChange={e => {
                  const val = e.target.value;
                  e.target.value = ""; // Reset dropdown value
                  promptStatusChangeModal(val);
                }} 
                defaultValue="" 
                style={{ cursor: 'pointer' }}
              >
                <option value="" disabled>-- Choose New Status --</option>
                {["No Response", "Acknowledged", "Booked", "Received", "Rejected"].map(s => {
                  const sequence = ["No Response", "Acknowledged", "Booked", "Received"];
                  const currentIdx = sequence.indexOf(req.status === "Order Placed" ? "No Response" : req.status);
                  const targetIdx = sequence.indexOf(s);
                  
                  let optionLabel = s;
                  let disabled = s === req.status;

                  if (s === req.status) {
                    optionLabel = `${s} (Current)`;
                  } else if (targetIdx !== -1 && currentIdx !== -1) {
                    if (targetIdx < currentIdx) {
                      optionLabel = `${s} (Move Back)`;
                    } else if (targetIdx === currentIdx + 1) {
                      optionLabel = `${s} (Next Stage)`;
                    }
                  }

                  return (
                    <option key={s} value={s} disabled={disabled}>
                      {optionLabel}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


// ----------------------------------------------------
// Password Strength Validator Helper & UI Indicator Component
// ----------------------------------------------------
const isPasswordStrong = (password) => {
  if (!password || password.length < 6) return false;
  return true;
};

export function PasswordStrengthIndicator({ password }) {
  const rules = [
    { label: "At least 8 characters", valid: password.length >= 8 },
    { label: "One uppercase letter (A-Z)", valid: /[A-Z]/.test(password) },
    { label: "One lowercase letter (a-z)", valid: /[a-z]/.test(password) },
    { label: "One number (0-9)", valid: /[0-9]/.test(password) },
    { label: "One special character (e.g. !@#$%^&*)", valid: /[!@#$%^&*(),.?\":{}|<>]/.test(password) }
  ];

  return (
    <div style={{ marginTop: '8px', fontSize: '11px', lineHeight: '1.4', background: '#f9f9f8', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '10px', textAlign: 'left' }}>
      <div style={{ fontWeight: '700', color: 'var(--text-main)', marginBottom: '6px' }}>Password Requirements:</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '4px' }}>
        {rules.map((rule, idx) => (
          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '6px', color: rule.valid ? '#16a34a' : 'var(--text-muted)', transition: 'color 0.2s' }}>
            <span style={{ fontWeight: 'bold' }}>{rule.valid ? "✓" : "○"}</span>
            <span>{rule.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ----------------------------------------------------
// Change Password Form Component (with visibility toggles)
// ----------------------------------------------------
export function ChangePasswordForm({ user, apiService, closeModal }) {
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  
  const [currentError, setCurrentError] = useState("");
  const [newError, setNewError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  
  const [success, setSuccess] = useState("");

  const handleFocus = (field) => {
    if (field === 'current') {
      setShowNew(false);
      setShowConfirm(false);
    } else if (field === 'new') {
      setShowCurrent(false);
      setShowConfirm(false);
    } else if (field === 'confirm') {
      setShowCurrent(false);
      setShowNew(false);
    }
  };

  const handleBlur = (e) => {
    const target = e.relatedTarget;
    if (!target || !['currentPass', 'newPass', 'confirmPass'].includes(target.name)) {
      setTimeout(() => {
        setShowCurrent(false);
        setShowNew(false);
        setShowConfirm(false);
      }, 100);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    setCurrentError("");
    setNewError("");
    setConfirmError("");
    setSuccess("");

    let hasError = false;

    if (!isPasswordStrong(newPass)) {
      setNewError("Please ensure your password meets all strength requirements.");
      hasError = true;
    }
    if (newPass !== confirmPass) {
      setConfirmError("New passwords do not match.");
      hasError = true;
    }

    if (hasError) return;

    // Mask passwords immediately on submission
    setShowCurrent(false);
    setShowNew(false);
    setShowConfirm(false);

    try {
      await apiService.changePassword(user.id, currentPass, newPass);
      setSuccess("Password changed successfully!");
      setTimeout(() => {
        closeModal();
      }, 1500);
    } catch (err) {
      setCurrentError(err.message || "Incorrect current password.");
    }
  };

  return (
    <form onSubmit={handleSavePassword} style={{ textAlign: 'left' }}>
      {success && <div style={{ color: 'var(--status-green)', fontSize: '12px', marginBottom: '10px' }}>✓ {success}</div>}
      <div className="form-group">
        <label>Current Password</label>
        <div style={{ position: 'relative' }}>
          <input 
            type={showCurrent ? "text" : "password"} 
            name="currentPass" 
            value={currentPass}
            onChange={e => { setCurrentPass(e.target.value); setCurrentError(""); }}
            onFocus={() => handleFocus('current')}
            onBlur={handleBlur}
            className="form-control" 
            required 
            style={{ cursor: 'text', paddingRight: '40px', border: currentError ? '1.5px solid var(--status-red)' : '1px solid var(--border-color)' }} 
          />
          <button 
            type="button" 
            onClick={() => setShowCurrent(!showCurrent)} 
            onMouseDown={e => e.preventDefault()}
            style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', color: 'var(--text-muted)' }} 
            title={showCurrent ? "Hide password" : "Show password"}
          >
            {showCurrent ? <Icons.EyeSlash /> : <Icons.Eye />}
          </button>
        </div>
        {currentError && <div style={{ color: 'var(--status-red)', fontSize: '11px', marginTop: '4px', textAlign: 'left' }}>⚠️ {currentError}</div>}
      </div>
      
      <div className="form-group">
        <label>New Password</label>
        <div style={{ position: 'relative' }}>
          <input 
            type={showNew ? "text" : "password"} 
            name="newPass" 
            value={newPass} 
            onChange={e => { setNewPass(e.target.value); if (isPasswordStrong(e.target.value)) setNewError(""); }} 
            onFocus={() => handleFocus('new')}
            onBlur={handleBlur}
            className="form-control" 
            required 
            style={{ cursor: 'text', paddingRight: '40px', border: newError ? '1.5px solid var(--status-red)' : '1px solid var(--border-color)' }} 
          />
          <button 
            type="button" 
            onClick={() => setShowNew(!showNew)} 
            onMouseDown={e => e.preventDefault()}
            style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', color: 'var(--text-muted)' }} 
            title={showNew ? "Hide password" : "Show password"}
          >
            {showNew ? <Icons.EyeSlash /> : <Icons.Eye />}
          </button>
        </div>
        {newError && <div style={{ color: 'var(--status-red)', fontSize: '11px', marginTop: '4px', textAlign: 'left' }}>⚠️ {newError}</div>}
        <PasswordStrengthIndicator password={newPass} />
      </div>

      <div className="form-group" style={{ marginBottom: '20px' }}>
        <label>Confirm Password</label>
        <div style={{ position: 'relative' }}>
          <input 
            type={showConfirm ? "text" : "password"} 
            name="confirmPass" 
            value={confirmPass} 
            onChange={e => { setConfirmPass(e.target.value); if (e.target.value === newPass) setConfirmError(""); }} 
            onFocus={() => handleFocus('confirm')}
            onBlur={handleBlur}
            className="form-control" 
            required 
            style={{ cursor: 'text', paddingRight: '40px', border: confirmError ? '1.5px solid var(--status-red)' : '1px solid var(--border-color)' }} 
          />
          <button 
            type="button" 
            onClick={() => setShowConfirm(!showConfirm)} 
            onMouseDown={e => e.preventDefault()}
            style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', color: 'var(--text-muted)' }} 
            title={showConfirm ? "Hide password" : "Show password"}
          >
            {showConfirm ? <Icons.EyeSlash /> : <Icons.Eye />}
          </button>
        </div>
        {confirmError && <div style={{ color: 'var(--status-red)', fontSize: '11px', marginTop: '4px', textAlign: 'left' }}>⚠️ {confirmError}</div>}
      </div>
      <button type="submit" className="btn-dark" style={{ cursor: 'pointer' }}>Change Password</button>
    </form>
  );
}

// ----------------------------------------------------
// Delete my account (App Store guideline 5.1.1(v))
// ----------------------------------------------------
export function DeleteAccountForm({ onDeleted, closeModal }) {
  const [password, setPassword] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const ready = password && confirmText.trim().toUpperCase() === "DELETE";

  const handleDelete = async (e) => {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError("");
    try {
      await apiService.deleteMyAccount(password);
      onDeleted();
    } catch (err) {
      setError(err.message || "Your account could not be deleted. Please try again.");
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleDelete} style={{ textAlign: 'left' }}>
      <p style={{ fontSize: '13px', color: 'var(--text-main)', lineHeight: 1.5, marginTop: 0 }}>
        This permanently deletes your Mill Mate login and your profile (name, phone number and photo). You will be signed out and cannot sign in again.
      </p>
      <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
        Orders, purchase orders and activity you recorded stay with your company, because they are its business records.
      </p>
      <div className="form-group">
        <label htmlFor="delete-account-password">Your password</label>
        <input id="delete-account-password" type="password" className="form-control" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" />
      </div>
      <div className="form-group">
        <label htmlFor="delete-account-confirm">Type DELETE to confirm</label>
        <input id="delete-account-confirm" className="form-control" value={confirmText} onChange={e => setConfirmText(e.target.value)} autoCapitalize="characters" autoComplete="off" />
      </div>
      {error && <div role="alert" style={{ color: 'var(--status-red)', fontSize: '13px', fontWeight: 600, marginBottom: '12px' }}>{error}</div>}
      <div style={{ display: 'flex', gap: '10px' }}>
        <button type="button" className="btn-dark" onClick={closeModal} style={{ flex: 1, cursor: 'pointer', backgroundColor: '#4B5563', marginBottom: 0 }} disabled={busy}>Cancel</button>
        <button type="submit" className="btn-dark" disabled={!ready || busy} style={{ flex: 1, cursor: ready && !busy ? 'pointer' : 'not-allowed', backgroundColor: 'var(--status-red)', marginBottom: 0, opacity: ready && !busy ? 1 : 0.55 }}>
          {busy ? 'Deleting...' : 'Delete account'}
        </button>
      </div>
    </form>
  );
}

// ----------------------------------------------------
// 7. SETTINGS MAIN VIEW COMPONENT
// ----------------------------------------------------
export function SettingsView({ state, navigateTo, openModal, closeModal, setModalContent }) {
  const user = state.currentUser;
  const isMainAdmin = user.role === "Main Admin";
  const isSubAdmin = user.role === "Sub Admin";

  const showSuppliers = isMainAdmin || (isSubAdmin && user.permissions?.manage_suppliers);
  const showLogs = isMainAdmin || (isSubAdmin && user.permissions?.view_logs);

  const openChangePasswordModal = () => {
    setModalContent(
      <ChangePasswordForm key="change-password-form" user={user} apiService={apiService} closeModal={closeModal} />,
      "Change Password"
    );
    openModal();
  };

  const openDeleteAccountModal = () => {
    setModalContent(
      <DeleteAccountForm
        key="delete-account-form"
        closeModal={closeModal}
        onDeleted={() => {
          closeModal();
          state.logout();
          state.showToast("Account Deleted", "Your Mill Mate account has been deleted.", "success");
        }}
      />,
      "Delete My Account"
    );
    openModal();
  };

  const handleSaveProfile = async (updatedUser) => {
    let saved;
    try {
      // Send avatar, name, and phone fields
      saved = await apiService.saveUser({
        id: updatedUser.id,
        name: updatedUser.name,
        phone: updatedUser.phone,
        avatar: updatedUser.avatar,
        avatarColor: updatedUser.avatarColor,
        profileColor: updatedUser.profileColor
      });
    } catch (err) {
      console.error("Failed to save profile settings:", err);
      state.showToast("Could Not Save Changes", err.message || "Your profile was not updated. Please try again.", "success");
      return;
    }
    if (!saved || !saved.id) {
      state.showToast("Could Not Save Changes", "The server did not confirm the update. Please try again.", "success");
      return;
    }
    state.setCurrentUser(saved);
    cacheCurrentUser(saved);
    state.showToast("Profile Saved", "Your profile changes were saved.", "success");
    closeModal();
  };

  const openProfileModal = (options = {}) => {
    setModalContent(
      <AvatarEditor 
        key={`avatar-editor-${Date.now()}`} 
        user={user} 
        initialEditingName={Boolean(options.startEditingName)}
        initialEditingPhone={Boolean(options.startEditingPhone)}
        onSave={handleSaveProfile} 
        onClose={closeModal} 
      />,
      "Customize Avatar"
    );
    openModal();
  };

  return (
    <div>
      <header className="app-header">
        <div className="header-left">
          <button className="back-btn" onClick={() => navigateTo('#home')} style={{ cursor: 'pointer' }}>
            <Icons.Back />
          </button>
          <h1 style={{ fontSize: '20px' }}>Settings</h1>
        </div>
      </header>

      <div>
        <div className="stat-card" style={{ marginBottom: '24px', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div onClick={() => openProfileModal({ startEditingName: false })} style={{ cursor: 'pointer', position: 'relative' }} title="Change Avatar & Profile">
                <UserAvatar user={user} size={48} />
              </div>
              <div style={{ textAlign: 'left' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span 
                    onClick={() => openProfileModal({ startEditingName: false })}
                    style={{ fontWeight: '800', fontSize: '16px', color: 'var(--text-main)', cursor: 'pointer' }}
                  >
                    {user.name}
                  </span>
                  <button 
                    type="button" 
                    onClick={() => openProfileModal({ startEditingName: true })}
                    style={{ 
                      background: 'none', 
                      border: 'none', 
                      cursor: 'pointer', 
                      padding: '2px 4px', 
                      color: 'var(--primary-orange)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: '4px'
                    }}
                    title="Edit Name"
                    aria-label="Edit Profile Name"
                  >
                    <Icons.Edit size={15} />
                  </button>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{user.role}</div>
                {user.phone ? (
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{user.phone}</div>
                ) : (
                  <button
                    type="button"
                    onClick={() => openProfileModal({ startEditingPhone: true })}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      marginTop: '4px',
                      color: 'var(--primary-orange)',
                      fontSize: '12px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    + Add number
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '12px', letterSpacing: '0.5px', paddingLeft: '4px', textAlign: 'left' }}>
          Account Settings
        </div>

        <div className="settings-menu">
          {showSuppliers && (
            <div className="settings-item" onClick={() => navigateTo('#settings/suppliers')} style={{ cursor: 'pointer' }}>
              <div className="settings-item-left">
                <Icons.Users />
                <span className="settings-title">Supplier Database</span>
              </div>
              <Icons.ChevronRight />
            </div>
          )}

          {isMainAdmin && (
            <div className="settings-item" onClick={() => navigateTo('#settings/company')} style={{ cursor: 'pointer' }}>
              <div className="settings-item-left">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" style={{ color: 'var(--primary-orange)' }}><path d="M3 21h18" /><path d="M5 21V7l8-4v18" /><path d="M19 21V11l-6-4" /><path d="M9 9v.01M9 12v.01M9 15v.01M9 18v.01" /></svg>
                <span className="settings-title">Company &amp; Subscription</span>
              </div>
              <Icons.ChevronRight />
            </div>
          )}
          {isMainAdmin && (
            <div className="settings-item" onClick={() => navigateTo('#settings/users')} style={{ cursor: 'pointer' }}>
              <div className="settings-item-left">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" style={{ color: 'var(--primary-orange)' }}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
                <span className="settings-title">User Management</span>
              </div>
              <Icons.ChevronRight />
            </div>
          )}

          {user.role !== "Employee" && (
            <div className="settings-item" onClick={() => navigateTo('#settings/notifications')} style={{ cursor: 'pointer' }}>
              <div className="settings-item-left">
                <Icons.Bell style={{ color: '#000000' }} />
                <span className="settings-title">Notification Preferences</span>
              </div>
              <Icons.ChevronRight />
            </div>
          )}

          {showLogs && (
            <div className="settings-item" onClick={() => navigateTo('#settings/logs')} style={{ cursor: 'pointer' }}>
              <div className="settings-item-left">
                <Icons.Document />
                <span className="settings-title">Audit Trail Logs</span>
              </div>
              <Icons.ChevronRight />
            </div>
          )}

          <div className="settings-item" onClick={openChangePasswordModal} style={{ cursor: 'pointer' }}>
            <div className="settings-item-left">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" style={{ color: 'var(--primary-orange)' }}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
              <span className="settings-title">Change Password</span>
            </div>
            <Icons.ChevronRight />
          </div>

          {!state.supportSession && (
            <div className="settings-item" onClick={openDeleteAccountModal} style={{ cursor: 'pointer' }}>
              <div className="settings-item-left">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" style={{ color: 'var(--status-red)' }}><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></svg>
                <span className="settings-title">Delete My Account</span>
              </div>
              <Icons.ChevronRight />
            </div>
          )}

          <div className="settings-item" style={{ color: 'var(--status-red)', cursor: 'pointer' }} onClick={state.logout}>
            <div className="settings-item-left">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" style={{ color: 'var(--status-red)' }}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
              <span className="settings-title" style={{ fontWeight: '700' }}>Log out</span>
            </div>
          </div>
        </div>
        {/* The decorative Mill Mate logo/tagline footer was removed: it had no
            function (no links, version or settings) and duplicated the Home
            header logo. */}
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 8. SUPPLIERS MANAGER SUB-VIEW COMPONENT
// ----------------------------------------------------
export function SuppliersView({ state, navigateTo, openModal, setModalContent, closeModal }) {
  const isAdmin = state.activeRole === "Main Admin" || state.activeRole === "Sub Admin";
  const [suppliers, setSuppliers] = useState(state.suppliers);

  useEffect(() => {
    setSuppliers(state.suppliers);
  }, [state.suppliers]);

  const handleSaveSupplier = async (supplierData, isEdit = false) => {
    if (isEdit) {
      const saved = await apiService.updateSupplier(supplierData.id, supplierData);
      state.setSuppliers(state.suppliers.map(s => s.id === supplierData.id ? saved : s));
    } else {
      const saved = await apiService.addSupplier(supplierData);
      state.setSuppliers([...state.suppliers, saved]);
    }
    closeModal();
  };

  const handleDeleteSupplier = async (supplierId) => {
    const target = (suppliers || []).find(s => s.id === supplierId);
    const name = target?.companyName || "this supplier";
    if (!window.confirm(`Are you sure you want to delete supplier "${name}"? This action cannot be undone.`)) {
      return;
    }
    try {
      await apiService.deleteSupplier(supplierId);
      state.setSuppliers((prev) => prev.filter(s => s.id !== supplierId));
      if (state.logEvent) {
        state.logEvent("Supplier Management", "Deleted Supplier", name);
      }
      closeModal();
    } catch (err) {
      alert(err.message || "Failed to delete supplier.");
    }
  };

  const openAddDialog = () => {
    setModalContent(
      <SupplierForm key={`new-sup-${Date.now()}`} onSave={handleSaveSupplier} />,
      "Add Supplier"
    );
    openModal();
  };

  const openEditDialog = (sup) => {
    setModalContent(
      <SupplierForm key={`edit-sup-${sup.id}-${Date.now()}`} supplier={sup} onSave={handleSaveSupplier} onDelete={handleDeleteSupplier} />,
      "Edit Supplier"
    );
    openModal();
  };

  return (
    <div>
      <header className="app-header">
        <div className="header-left">
          <button className="back-btn" onClick={() => navigateTo('#settings')}>
            <Icons.Back />
          </button>
          <h1 style={{ fontSize: '18px' }}>Suppliers</h1>
        </div>
        <div className="header-right">
          {isAdmin && <button className="btn-orange" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={openAddDialog}>Add New</button>}
        </div>
      </header>

      <div style={{ paddingTop: '10px' }}>
        {suppliers.map(sup => (
          <div key={sup.id} style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', padding: '16px', marginBottom: '12px', boxShadow: 'var(--shadow-sm)', textAlign: 'left' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)' }}>{sup.companyName}</h3>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>Contact: {sup.contactPerson}</div>
              </div>
              {isAdmin && (
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button className="badge-view-details" onClick={() => openEditDialog(sup)} style={{ backgroundColor: 'var(--primary-orange)' }}>Edit</button>
                  <button
                    onClick={() => handleDeleteSupplier(sup.id)}
                    title="Delete supplier"
                    style={{
                      background: '#fee2e2',
                      border: '1px solid #fecaca',
                      color: '#dc2626',
                      borderRadius: '4px',
                      padding: '4px 8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <Icons.Trash size={14} />
                  </button>
                </div>
              )}
            </div>
            <div style={{ fontSize: '12px', marginBottom: '6px', lineHeight: '1.4' }}>
              <b>WA:</b> {sup.whatsappNumber} &nbsp;&bull;&nbsp; <b>Email:</b> {sup.email}
            </div>
            {sup.gst && <div style={{ fontSize: '12px', marginBottom: '6px' }}><b>GST No:</b> {sup.gst}</div>}
            <div style={{ fontSize: '12px', marginBottom: '6px' }}><b>Rating:</b> {"⭐".repeat(sup.rating || 5)}</div>
            {sup.remarks && <div style={{ fontSize: '12px', marginBottom: '6px', fontStyle: 'italic', color: 'var(--text-muted)' }}><b>Remarks:</b> {sup.remarks}</div>}
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', background: 'var(--bg-cream)', padding: '6px 10px', borderRadius: '4px', marginTop: '6px' }}>
              <b>Products:</b> {sup.products}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SupplierForm({ supplier, onSave, onDelete }) {
  const [company, setCompany] = useState(supplier?.companyName || "");
  const [contact, setContact] = useState(supplier?.contactPerson || "");
  const [phone, setPhone] = useState(supplier?.whatsappNumber || supplier?.phoneNumber || "");
  const [email, setEmail] = useState(supplier?.email || "");
  const [address, setAddress] = useState(supplier?.address || "");
  const [products, setProducts] = useState(supplier?.products || "");
  const [gst, setGst] = useState(supplier?.gst || "");
  const [rating, setRating] = useState(supplier?.rating ? String(supplier.rating) : "");
  const [remarks, setRemarks] = useState(supplier?.remarks || "");
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    setCompany(supplier?.companyName || "");
    setContact(supplier?.contactPerson || "");
    setPhone(supplier?.whatsappNumber || supplier?.phoneNumber || "");
    setEmail(supplier?.email || "");
    setAddress(supplier?.address || "");
    setProducts(supplier?.products || "");
    setGst(supplier?.gst || "");
    setRating(supplier?.rating ? String(supplier.rating) : "");
    setRemarks(supplier?.remarks || "");
    setValidationError("");
  }, [supplier]);

  const handleSave = () => {
    if (!company.trim() || !contact.trim() || !phone.trim() || !products.trim()) {
      setValidationError("Please fill in Company name, Contact person, WhatsApp number, and Products Supplied.");
      return;
    }
    const data = {
      id: supplier ? supplier.id : `sup-${Date.now()}`,
      companyName: company.trim(),
      contactPerson: contact.trim(),
      whatsappNumber: phone.trim(),
      phoneNumber: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      products: products.trim(),
      gst: gst.trim(),
      rating: rating ? parseInt(rating, 10) : 5,
      remarks: remarks.trim()
    };
    onSave(data, !!supplier);
  };

  return (
    <div style={{ textAlign: 'left' }}>
      {validationError && (
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', padding: '10px', borderRadius: '6px', color: '#b91c1c', fontSize: '12px', fontWeight: '700', marginBottom: '14px' }}>
          ⚠️ {validationError}
        </div>
      )}

      <div className="form-group">
        <label>Company Name</label>
        <input type="text" className="form-control" placeholder="Company Name" value={company} onChange={e => setCompany(e.target.value)} autoComplete="off" />
      </div>
      <div className="form-group">
        <label>Contact Person</label>
        <input type="text" className="form-control" placeholder="Contact Person" value={contact} onChange={e => setContact(e.target.value)} autoComplete="off" />
      </div>
      <div className="form-row">
        <div className="form-group">
          <label>WhatsApp Number</label>
          <input type="text" className="form-control" placeholder="WhatsApp Number" value={phone} onChange={e => setPhone(e.target.value)} autoComplete="off" />
        </div>
        <div className="form-group">
          <label>GST Number (Optional)</label>
          <input type="text" className="form-control" placeholder="GST Number" value={gst} onChange={e => setGst(e.target.value)} autoComplete="off" />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label>Email (Optional)</label>
          <input type="email" className="form-control" placeholder="Email Address" value={email} onChange={e => setEmail(e.target.value)} autoComplete="off" />
        </div>
        <div className="form-group">
          <label>Rating (1-5 Stars)</label>
          <select className="form-control" value={rating} onChange={e => setRating(e.target.value)} style={{ cursor: 'pointer' }}>
            <option value="">Select Rating</option>
            <option value="5">5 Stars ⭐⭐⭐⭐⭐</option>
            <option value="4">4 Stars ⭐⭐⭐⭐</option>
            <option value="3">3 Stars ⭐⭐⭐</option>
            <option value="2">2 Stars ⭐⭐</option>
            <option value="1">1 Star ⭐</option>
          </select>
        </div>
      </div>
      <div className="form-group">
        <label>Address (Optional)</label>
        <input type="text" className="form-control" placeholder="Address" value={address} onChange={e => setAddress(e.target.value)} autoComplete="off" />
      </div>
      <div className="form-group">
        <label>Products Supplied</label>
        <input type="text" className="form-control" placeholder="Products Supplied (e.g. bearings, valves)" value={products} onChange={e => setProducts(e.target.value)} autoComplete="off" />
      </div>
      <div className="form-group">
        <label>Supplier Remarks (Optional)</label>
        <textarea className="form-control" rows="2" placeholder="Supplier Remarks (e.g. fast shipping)" value={remarks} onChange={e => setRemarks(e.target.value)} style={{ resize: 'vertical' }} autoComplete="off"></textarea>
      </div>
      <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
        <button className="btn-dark" onClick={handleSave} style={{ flex: 1, cursor: 'pointer' }}>
          {supplier ? 'Update Supplier' : 'Save Supplier'}
        </button>
        {supplier && onDelete && (
          <button
            type="button"
            onClick={() => onDelete(supplier.id)}
            style={{
              padding: '10px 16px',
              backgroundColor: '#fee2e2',
              color: '#dc2626',
              border: '1px solid #f87171',
              borderRadius: '6px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Icons.Trash size={16} /> Delete
          </button>
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 9. NOTIFICATION PREFERENCES VIEW COMPONENT
// ----------------------------------------------------
export function NotificationPreferencesView({ state, navigateTo }) {
  const [whatsapp, setWhatsapp] = useState(localStorage.getItem("pms_notif_pref_whatsapp") !== "false");
  const [appNotifs, setAppNotifs] = useState(localStorage.getItem("pms_notif_pref_app") !== "false");

  const handleToggle = (type) => {
    if (type === 'whatsapp') {
      const val = !whatsapp;
      setWhatsapp(val);
      localStorage.setItem("pms_notif_pref_whatsapp", val ? "true" : "false");
      state.logEvent("Toggled Notification Preferences", "WhatsApp Preference", val ? "Enabled" : "Disabled");
    } else {
      const val = !appNotifs;
      setAppNotifs(val);
      localStorage.setItem("pms_notif_pref_app", val ? "true" : "false");
      state.logEvent("Toggled Notification Preferences", "App Preference", val ? "Enabled" : "Disabled");
    }
  };

  return (
    <div>
      <header className="app-header">
        <div className="header-left">
          <button className="back-btn" onClick={() => navigateTo('#settings')} style={{ cursor: 'pointer' }}>
            <Icons.Back />
          </button>
          <h1 style={{ fontSize: '18px' }}>Preferences</h1>
        </div>
      </header>

      <div style={{ paddingTop: '10px' }}>
        <div style={{ background: '#fff', borderRadius: '12px', padding: '20px', boxShadow: 'var(--shadow-sm)', textAlign: 'left' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div>
              <div style={{ fontWeight: '700', fontSize: '14px', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Icons.WhatsApp /> WhatsApp Alerts
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>Receive automated alerts via WhatsApp.</div>
            </div>
            <label className="switch">
              <input type="checkbox" checked={whatsapp} onChange={() => handleToggle('whatsapp')} style={{ cursor: 'pointer' }} />
              <span className="slider round"></span>
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: '700', fontSize: '14px', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '16px' }}>🔔</span> App Push Toast
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>Get real-time push toast alerts inside app.</div>
            </div>
            <label className="switch">
              <input type="checkbox" checked={appNotifs} onChange={() => handleToggle('app')} style={{ cursor: 'pointer' }} />
              <span className="slider round"></span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 10. AUDIT TRAIL LOGS VIEW COMPONENT (WITH BULK DELETE)
// ----------------------------------------------------
export function AuditLogsView({ state, navigateTo, openModal, closeModal, setModalContent }) {
  const [logs, setLogs] = useState(state.logs);
  const [query, setQuery] = useState("");
  const [selectedIndices, setSelectedIndices] = useState(new Set());

  useEffect(() => {
    const q = query.toLowerCase();
    const filtered = state.logs.filter(log => 
      log.action.toLowerCase().includes(q) ||
      log.userName.toLowerCase().includes(q) ||
      (log.details && log.details.toLowerCase().includes(q))
    );
    setLogs(filtered);
    setSelectedIndices(new Set());
  }, [query, state.logs]);

  const toggleSelect = (idx) => {
    const next = new Set(selectedIndices);
    if (next.has(idx)) {
      next.delete(idx);
    } else {
      next.add(idx);
    }
    setSelectedIndices(next);
  };

  const toggleSelectAll = () => {
    if (selectedIndices.size === logs.length && logs.length > 0) {
      setSelectedIndices(new Set());
    } else {
      const all = new Set(logs.map((_, idx) => idx));
      setSelectedIndices(all);
    }
  };

  const handleExport = () => {
    let csvContent = "Timestamp,User,Role,Action,Previous Value,Updated Value,Details\n";

    logs.forEach(log => {
      const row = [
        log.timestamp,
        `"${log.userName.replace(/"/g, '""')}"`,
        `"${log.role.replace(/"/g, '""')}"`,
        `"${log.action.replace(/"/g, '""')}"`,
        `"${log.previousValue.replace(/"/g, '""')}"`,
        `"${log.updatedValue.replace(/"/g, '""')}"`,
        `"${log.details ? log.details.replace(/"/g, '""') : ''}"`
      ].join(",");
      csvContent += row + "\n";
    });

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `MillMate_Audit_Logs_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Requirement 15: Bulk Delete Selected Logs with Confirmation Dialog
  const handleBulkDelete = () => {
    if (selectedIndices.size === 0) return;

    const count = selectedIndices.size;
    const confirmContent = (
      <div style={{ textAlign: 'left', fontFamily: 'var(--font-family)' }}>
        <p style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '12px' }}>
          Delete {count} selected log{count > 1 ? 's' : ''}?
        </p>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: '1.4', marginBottom: '20px' }}>
          Are you sure you want to permanently delete the selected audit trail entries? This action cannot be undone.
        </p>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            type="button" 
            className="btn-dark" 
            style={{ flex: 1, backgroundColor: '#4B5563', marginBottom: 0, cursor: 'pointer' }}
            onClick={closeModal}
          >
            Cancel
          </button>
          <button 
            type="button" 
            className="btn-orange" 
            style={{ flex: 1.5, backgroundColor: 'var(--status-red)', borderColor: 'var(--status-red)', cursor: 'pointer' }}
            onClick={async () => {
              const logsToDelete = logs.filter((_, idx) => selectedIndices.has(idx));
              const ids = logsToDelete.map(log => log.logId).filter(Number.isInteger);
              try {
                // Deleted on the server so they don't come back on the next reload.
                if (ids.length > 0) await apiService.deleteLogs(ids);
              } catch (err) {
                closeModal();
                state.showToast("Delete Failed", err.message || "Could not delete the logs. Please try again.", "success");
                return;
              }
              const remainingLogs = state.logs.filter(log => !logsToDelete.includes(log));
              state.setLogs(remainingLogs);
              setSelectedIndices(new Set());
              closeModal();
              state.showToast("Logs Deleted", `Successfully removed ${count} log entry(s).`, "success");
            }}
          >
            Delete
          </button>
        </div>
      </div>
    );

    setModalContent(confirmContent, "Confirm Deletion");
    openModal();
  };

  const isMainAdmin = state.currentUser.role === "Main Admin";

  return (
    <div>
      <header className="app-header">
        <div className="header-left">
          <button className="back-btn" onClick={() => navigateTo('#settings')} style={{ cursor: 'pointer' }}>
            <Icons.Back />
          </button>
          <h1 style={{ fontSize: '18px' }}>Audit Trail Logs</h1>
        </div>
        <div className="header-right" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {isMainAdmin && selectedIndices.size > 0 && (
            <button 
              className="btn-orange" 
              style={{ 
                padding: '6px 12px', 
                fontSize: '11px', 
                cursor: 'pointer', 
                backgroundColor: 'var(--status-red)', 
                borderColor: 'var(--status-red)',
                color: '#ffffff',
                fontWeight: '800'
              }} 
              onClick={handleBulkDelete}
            >
              Delete Selected ({selectedIndices.size})
            </button>
          )}
          <button className="btn-orange" style={{ padding: '6px 12px', fontSize: '11px', cursor: 'pointer' }} onClick={handleExport}>Export CSV</button>
        </div>
      </header>

      <div style={{ paddingTop: '10px' }}>
        <div className="form-group">
          <input type="text" className="form-control" placeholder="Search logs by action, user, or details..." value={query} onChange={e => setQuery(e.target.value)} style={{ cursor: 'text' }} />
        </div>

        {/* Selection Toolbar */}
        {isMainAdmin && logs.length > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', marginBottom: '12px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '700', color: 'var(--text-main)' }}>
              <input 
                type="checkbox" 
                checked={selectedIndices.size === logs.length && logs.length > 0} 
                onChange={toggleSelectAll} 
                style={{ width: '16px', height: '16px', cursor: 'pointer' }}
              />
              <span>Select All ({logs.length})</span>
            </label>
            {selectedIndices.size > 0 && (
              <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--primary-orange)' }}>
                {selectedIndices.size} Selected
              </span>
            )}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {logs.length === 0 ? (
            <p style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>No logs found.</p>
          ) : (
            logs.map((log, idx) => {
              const timeStr = new Date(log.timestamp).toLocaleString('en-GB');
              const isSelected = selectedIndices.has(idx);
              return (
                <div 
                  key={idx} 
                  style={{ 
                    background: isSelected ? '#fef3c7' : 'var(--card-bg)', 
                    border: isSelected ? '1.5px solid var(--primary-orange)' : '1px solid var(--border-color)', 
                    borderRadius: 'var(--border-radius-sm)', 
                    padding: '12px', 
                    fontSize: '12px', 
                    lineHeight: '1.4', 
                    textAlign: 'left',
                    display: 'flex',
                    gap: '12px',
                    alignItems: 'flex-start',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {isMainAdmin && (
                    <input 
                      type="checkbox" 
                      checked={isSelected} 
                      onChange={() => toggleSelect(idx)} 
                      style={{ marginTop: '2px', width: '16px', height: '16px', cursor: 'pointer' }}
                    />
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '10px', marginBottom: '4px' }}>
                      <span>{timeStr}</span>
                      <b>{log.userName} ({log.role})</b>
                    </div>
                    <div><b>Action:</b> {log.action}</div>
                    {log.previousValue !== "None" || log.updatedValue !== "None" ? (
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {log.previousValue} &rarr; {log.updatedValue}
                      </div>
                    ) : null}
                    {log.details && <div style={{ fontSize: '11px', background: 'var(--bg-cream)', padding: '4px 8px', borderRadius: '4px', marginTop: '6px', color: '#555' }}>{log.details}</div>}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 11. ORDER HISTORY VIEW COMPONENT
// ----------------------------------------------------
export function OrderHistoryView({ state, navigateTo }) {
  const user = state.currentUser;
  const isEmployee = user.role === "Employee";

  const [searchQuery, setSearchQuery] = useState("");

  // Every order that reached Received / Completed belongs in history as soon
  // as it is received (it used to appear only 14 days later). The list is
  // derived from the persisted order status, so an order shows up exactly
  // once no matter how often its status is saved. Rejected orders are not
  // history: they are listed under Rejected Orders and wait in Requested
  // Orders to be placed with another supplier.
  let filteredRequests = state.requests.filter(r => {
    if (isEmployee && r.employeeName !== user.name) return false;
    return r.status === "Received" || r.status === "Completed";
  });

  // Apply Smart Search
  if (searchQuery.trim()) {
    const kws = searchQuery.toLowerCase().split(/\s+/).filter(k => k.trim());
    filteredRequests = filteredRequests.filter(r => {
      const prodName = (r.productName || "").toLowerCase();
      const desc = (r.description || "").toLowerCase();
      return kws.every(kw => prodName.includes(kw) || desc.includes(kw));
    });
  }

  // Most recently received first.
  const sorted = [...filteredRequests].sort((a, b) => {
    return new Date(b.actualDeliveryDate || b.date) - new Date(a.actualDeliveryDate || a.date);
  });

  return (
    <div>
      <header className="app-header">
        <div className="header-left">
          <button className="back-btn" onClick={() => navigateTo('#home')} style={{ cursor: 'pointer' }}>
            <Icons.Back />
          </button>
          <h1 style={{ fontSize: '20px' }}>Order history</h1>
        </div>
        <div className="header-right">
          <div style={{ background: '#e5dec9', fontSize: '12px', fontWeight: '800', padding: '4px 8px', borderRadius: '4px', color: 'var(--text-main)' }}>
            {filteredRequests.length}
          </div>
        </div>
      </header>

      <div style={{ paddingTop: '10px' }}>
        {/* Smart Search Bar */}
        <div style={{ marginBottom: '16px', position: 'relative' }}>
          <input 
            type="text" 
            className="form-control" 
            placeholder="Search by product name or description..." 
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ 
              paddingLeft: '38px', 
              borderRadius: '12px', 
              height: '42px', 
              fontSize: '13px', 
              cursor: 'text',
              border: '1px solid var(--border-color)',
              boxShadow: 'var(--shadow-sm)'
            }}
          />
          <div style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </div>
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery("")}
              style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
            >
              ✕
            </button>
          )}
        </div>

        {sorted.length === 0 ? (
          <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
            {searchQuery.trim() ? "No matching orders found." : "No completed history found."}
          </div>
        ) : (
          sorted.map(req => {
            const supplier = state.suppliers.find(s => s.id === req.supplierId) || { companyName: "Not Assigned" };
            return (
              <div key={req.id} className="live-order-card" onClick={() => navigateTo(`#order-details?id=${req.id}`)} style={{ cursor: 'pointer' }}>
                <div className="card-header-row">
                  <h3>{supplier.companyName}</h3>
                  <span className="badge-view-details">Details</span>
                </div>
                
                <div className="card-product-line">
                  Product name - <b>{req.productName}</b> ({req.qty} {req.units})
                </div>

                {req.actualDeliveryDate && (
                  <div className="card-product-line">
                    Received on - <b>{new Date(req.actualDeliveryDate).toLocaleDateString('en-GB')}</b>
                  </div>
                )}

                <div className="card-status-line">
                  <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>{req.poNumber || req.id}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className={`status-badge ${req.status.toLowerCase().replace(/ /g, '')}`}>{req.status}</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 11b. REJECTED ORDERS VIEW COMPONENT
// ----------------------------------------------------
export function RejectedOrdersView({ state, navigateTo }) {
  const user = state.currentUser;
  const isEmployee = user.role === "Employee";

  const [searchQuery, setSearchQuery] = useState("");

  let filteredRequests = state.requests.filter(r => {
    // Show orders currently Rejected OR that were ever rejected (wasRejected flag)
    // so that re-placed orders remain in history even after status changes.
    const isCurrentlyRejected = r.status === "Rejected";
    const wasEverRejected = r.wasRejected === true || (r.rejections || []).length > 0 || !!r.history?.some(h => h.status === "Rejected");
    if (!isCurrentlyRejected && !wasEverRejected) return false;
    if (r.deletedByUserIds && r.deletedByUserIds.includes(user.id)) return false;
    return true;
  });

  // Apply Smart Search
  if (searchQuery.trim()) {
    const kws = searchQuery.toLowerCase().split(/\s+/).filter(k => k.trim());
    filteredRequests = filteredRequests.filter(r => {
      const prodName = (r.productName || "").toLowerCase();
      const desc = (r.description || "").toLowerCase();
      return kws.every(kw => prodName.includes(kw) || desc.includes(kw));
    });
  }

  const sorted = [...filteredRequests].sort((a, b) => {
    return new Date(b.date) - new Date(a.date);
  });

  const handleDelete = async (e, req) => {
    e.stopPropagation();
    const confirmDelete = window.confirm("Are you sure you want to remove this rejected order from your view? This action cannot be undone.");
    if (!confirmDelete) return;

    try {
      const updatedReq = {
        ...req,
        deletedByUserIds: [...(req.deletedByUserIds || []), user.id]
      };
      const saved = await apiService.updateRequest(req.id, updatedReq);
      state.setRequests(state.requests.map(r => r.id === req.id ? saved : r));
      state.logEvent("Removed Rejected Order Card", "None", "None", `Employee removed rejected order ${req.id} from their view.`);
      state.showToast("Success", "Removed from your view successfully.", "success");
    } catch (err) {
      state.showToast("Error", err.message || "Failed to remove order.", "success");
    }
  };

  return (
    <div>
      <header className="app-header">
        <div className="header-left">
          <button className="back-btn" onClick={() => navigateTo('#home')} style={{ cursor: 'pointer' }}>
            <Icons.Back />
          </button>
          <h1 style={{ fontSize: '20px' }}>Rejected orders</h1>
        </div>
        <div className="header-right">
          <div style={{ background: '#f8d7da', fontSize: '12px', fontWeight: '800', padding: '4px 8px', borderRadius: '4px', color: '#721c24' }}>
            {filteredRequests.length}
          </div>
        </div>
      </header>

      <div style={{ paddingTop: '10px' }}>
        {/* Smart Search Bar */}
        <div style={{ marginBottom: '16px', position: 'relative' }}>
          <input 
            type="text" 
            className="form-control" 
            placeholder="Search by product name or description..." 
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ 
              paddingLeft: '38px', 
              borderRadius: '12px', 
              height: '42px', 
              fontSize: '13px', 
              cursor: 'text',
              border: '1px solid var(--border-color)',
              boxShadow: 'var(--shadow-sm)'
            }}
          />
          <div style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </div>
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery("")}
              style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
            >
              ✕
            </button>
          )}
        </div>

        {sorted.length === 0 ? (
          <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
            {searchQuery.trim() ? "No matching orders found." : "No rejected orders found."}
          </div>
        ) : (
          sorted.map(req => {
            const currentSupplier = state.suppliers.find(s => s.id === req.supplierId);
            return (
              <div key={req.id} className="live-order-card" style={{ padding: '16px', position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700' }}>{req.id}</span>
                  {isEmployee && (
                    <button 
                      onClick={(e) => handleDelete(e, req)}
                      style={{ 
                        background: 'none', 
                        border: 'none', 
                        color: 'var(--status-red)', 
                        cursor: 'pointer', 
                        padding: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '4px',
                        transition: 'background-color 0.2s'
                      }}
                      title="Remove from my view"
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        <line x1="10" y1="11" x2="10" y2="17"></line>
                        <line x1="14" y1="11" x2="14" y2="17"></line>
                      </svg>
                    </button>
                  )}
                </div>

                <div style={{ marginBottom: '12px', textAlign: 'left' }}>
                  <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-main)' }}>
                    {req.productName}
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
                    Qty: <b>{req.qty} {req.units}</b> • Requested by: <b>{req.employeeName}</b>
                  </div>
                </div>

                {/* Where the same order is now: waiting in Requested Orders, or re-placed */}
                {req.status === "Rejected" ? (
                  <div
                    onClick={() => navigateTo(`#requested-orders?id=${req.id}`)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fffaf0', border: '1px solid #fbd38d', borderRadius: '6px', padding: '4px 10px', fontSize: '11px', fontWeight: '800', color: '#9c4221', marginBottom: '10px', cursor: 'pointer' }}
                  >
                    ↺ Back in Requested Orders — awaiting another supplier
                  </div>
                ) : (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#f0fff4', border: '1px solid #9ae6b4', borderRadius: '6px', padding: '4px 10px', fontSize: '11px', fontWeight: '800', color: '#276749', marginBottom: '10px', wordBreak: 'break-word' }}>
                    ✓ Re-placed{currentSupplier ? ` with ${currentSupplier.companyName}` : ''} — now {req.status === "Received" ? 'in Order History' : `in Live Orders (${req.status})`}
                  </div>
                )}

                <RejectionBanner req={req} />
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 12. LOGIN VIEW COMPONENT
// ----------------------------------------------------
export function LoginView({ onLogin }) {
  // Splash Screen Transition State (Small to Big)
  const [showSplash, setShowSplash] = useState(true);
  const [splashFading, setSplashFading] = useState(false);

  useEffect(() => {
    // Logo grows smoothly from small to big over 1.7s
    const fadeTimer = setTimeout(() => {
      setSplashFading(true);
    }, 1700);

    // Fade out and reveal sign in page
    const removeTimer = setTimeout(() => {
      setShowSplash(false);
    }, 2250);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  // Login fields start empty. Never prefill or auto-submit credentials:
  // that would log anyone who opens the app in as admin.
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  // Company code: remembered on this device. Empty = the original company
  // (Alagiri Duplex), so existing users can sign in exactly as before.
  const [companyCode, setCompanyCode] = useState(() => getCompanyCode());

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errorKey, setErrorKey] = useState(0);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    const cleanUsername = (username || "").trim();
    const cleanPassword = (password || "").trim();
    if (!cleanUsername || !cleanPassword) {
      setError("Please fill in both fields.");
      setErrorKey(prev => prev + 1);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const user = await apiService.authenticate(cleanUsername, cleanPassword, companyCode);
      onLogin(user);
    } catch (err) {
      const errMsg = err.message || "Invalid username or password";
      setError(errMsg);
      setErrorKey(prev => prev + 1);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-view-container">
      {/* Splash Transition (Logo grows smoothly from small to big) */}
      {showSplash && (
        <div 
          className={`splash-screen-overlay ${splashFading ? 'fading' : ''}`}
          onClick={() => { setSplashFading(true); setTimeout(() => setShowSplash(false), 200); }}
        >
          <div className="splash-logo-wrapper">
            <img 
              src="/millmate-icon.png" 
              alt="Mill Mate" 
              className="splash-logo-img" 
            />
          </div>
        </div>
      )}

      <div className={`login-content-wrapper ${showSplash && !splashFading ? 'hidden' : 'visible'}`}>
        <div style={{ textAlign: 'center', marginBottom: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{
            width: '84px',
            height: '84px',
            borderRadius: '20px',
            overflow: 'hidden',
            boxShadow: '0 8px 24px rgba(230, 126, 53, 0.22), 0 2px 8px rgba(0,0,0,0.05)',
            marginBottom: '14px',
            backgroundColor: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid rgba(0,0,0,0.06)',
            padding: '6px'
          }}>
            <img 
              src="/millmate-icon.png" 
              alt="Mill Mate Icon" 
              style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
            />
          </div>
          <img 
            src="/millmate-logo.png" 
            alt="Mill Mate" 
            style={{ height: '44px', maxWidth: '250px', objectFit: 'contain', marginBottom: '4px' }} 
          />
        </div>

        <div style={{ background: 'var(--card-bg)', border: '1.5px solid var(--border-color)', borderRadius: 'var(--border-radius-lg)', padding: '24px', boxShadow: 'var(--shadow-md)' }}>
          {error && (
            <div key={errorKey} className="login-error-banner">
              ⚠️ {error}
            </div>
          )}

          {/* LOG IN FORM */}
          <form onSubmit={handleLoginSubmit} style={{ textAlign: 'left' }}>
            <h2 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '16px', color: 'var(--text-main)' }}>Sign In to your account</h2>
            
            <div className="form-group">
              <label>Company Code</label>
              <input type="text" className="form-control" placeholder="Leave empty if not given" value={companyCode} onChange={e => setCompanyCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} maxLength={20} autoCapitalize="characters" autoCorrect="off" spellCheck={false} autoComplete="organization" style={{ cursor: 'text', textTransform: 'uppercase', letterSpacing: '1px' }} />
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>Given by your administrator.</div>
            </div>

            <div className="form-group">
              <label>Username</label>
              <input type="text" className="form-control" placeholder="Enter Username" value={username} onChange={e => setUsername(e.target.value)} required style={{ cursor: 'text' }} />
            </div>

            <div className="form-group" style={{ marginBottom: '20px' }}>
              <label>Password</label>
              <div style={{ position: 'relative' }}>
                <input type={showPassword ? "text" : "password"} className="form-control" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required style={{ cursor: 'text', paddingRight: '40px' }} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', color: 'var(--text-muted)' }} title={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <Icons.EyeSlash /> : <Icons.Eye />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-orange" disabled={loading} style={{ width: '100%', padding: '12px', fontSize: '14px', cursor: 'pointer' }}>
              {loading ? "Authenticating..." : "Login"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 13. FORCE CHANGE PASSWORD VIEW
// ----------------------------------------------------
export function ForceChangePasswordView({ state, user, onPasswordChanged }) {
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [error, setError] = useState("");
  const [newError, setNewError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const handleFocus = (field) => {
    if (field === 'new') {
      setShowConfirmPass(false);
    } else if (field === 'confirm') {
      setShowNewPass(false);
    }
  };

  const handleBlur = (e) => {
    const target = e.relatedTarget;
    if (!target || !['newPass', 'confirmPass'].includes(target.name)) {
      setTimeout(() => {
        setShowNewPass(false);
        setShowConfirmPass(false);
      }, 100);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNewError("");
    setConfirmError("");
    
    let hasError = false;

    if (!isPasswordStrong(newPass)) {
      setNewError("Please ensure your password meets all strength requirements.");
      hasError = true;
    }
    if (newPass !== confirmPass) {
      setConfirmError("Passwords do not match.");
      hasError = true;
    }

    if (hasError) return;

    // Mask passwords immediately on submission
    setShowNewPass(false);
    setShowConfirmPass(false);

    setLoading(true);
    try {
      const updatedUser = await apiService.forceChangePassword(user.id, newPass);
      if (state && state.showToast) {
        state.showToast("Password Updated", "Password changed successfully! Welcome to Mill Mate.", "success");
      }
      onPasswordChanged(updatedUser);
    } catch (err) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '80vh', justifyContent: 'center', padding: '20px' }}>
      <div style={{ textAlign: 'center', marginBottom: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{
          width: '72px',
          height: '72px',
          borderRadius: '16px',
          overflow: 'hidden',
          boxShadow: '0 6px 20px rgba(230, 126, 53, 0.18)',
          marginBottom: '12px',
          backgroundColor: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '5px'
        }}>
          <img src="/millmate-icon.png" alt="Mill Mate" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        </div>
        <img src="/millmate-logo.png" alt="Mill Mate" style={{ height: '32px', maxWidth: '180px', objectFit: 'contain', marginBottom: '12px' }} />
        <h1 style={{ fontSize: '20px', color: 'var(--text-main)', fontWeight: '800' }}>Setup New Password</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '4px' }}>For security, you must update your temporary password on your first login.</p>
      </div>

      <div style={{ background: 'var(--card-bg)', border: '1.5px solid var(--border-color)', borderRadius: 'var(--border-radius-lg)', padding: '24px', boxShadow: 'var(--shadow-md)' }}>
        <form onSubmit={handleSubmit} style={{ textAlign: 'left' }}>
          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fee2e2', color: '#ef4444', padding: '10px 14px', borderRadius: '8px', fontSize: '12px', marginBottom: '16px' }}>
              ⚠️ {error}
            </div>
          )}

          <div className="form-group">
            <label>New Password</label>
            <div style={{ position: 'relative' }}>
              <input 
                type={showNewPass ? "text" : "password"} 
                name="newPass"
                className="form-control" 
                placeholder="••••••••" 
                value={newPass} 
                onChange={e => { setNewPass(e.target.value); if (isPasswordStrong(e.target.value)) setNewError(""); }} 
                onFocus={() => handleFocus('new')}
                onBlur={handleBlur}
                required 
                style={{ cursor: 'text', paddingRight: '40px', border: newError ? '1.5px solid var(--status-red)' : '1px solid var(--border-color)' }} 
              />
              <button 
                type="button" 
                onClick={() => setShowNewPass(!showNewPass)} 
                onMouseDown={e => e.preventDefault()}
                style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', color: 'var(--text-muted)' }} 
                title={showNewPass ? "Hide password" : "Show password"}
              >
                {showNewPass ? <Icons.EyeSlash /> : <Icons.Eye />}
              </button>
            </div>
            {newError && <div style={{ color: 'var(--status-red)', fontSize: '11px', marginTop: '4px', textAlign: 'left' }}>⚠️ {newError}</div>}
            <PasswordStrengthIndicator password={newPass} />
          </div>

          <div className="form-group" style={{ marginBottom: '20px' }}>
            <label>Confirm Password</label>
            <div style={{ position: 'relative' }}>
              <input 
                type={showConfirmPass ? "text" : "password"} 
                name="confirmPass"
                className="form-control" 
                placeholder="••••••••" 
                value={confirmPass} 
                onChange={e => { setConfirmPass(e.target.value); if (e.target.value === newPass) setConfirmError(""); }} 
                onFocus={() => handleFocus('confirm')}
                onBlur={handleBlur}
                required 
                style={{ cursor: 'text', paddingRight: '40px', border: confirmError ? '1.5px solid var(--status-red)' : '1px solid var(--border-color)' }} 
              />
              <button 
                type="button" 
                onClick={() => setShowConfirmPass(!showConfirmPass)} 
                onMouseDown={e => e.preventDefault()}
                style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'none', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', color: 'var(--text-muted)' }} 
                title={showConfirmPass ? "Hide password" : "Show password"}
              >
                {showConfirmPass ? <Icons.EyeSlash /> : <Icons.Eye />}
              </button>
            </div>
            {confirmError && <div style={{ color: 'var(--status-red)', fontSize: '11px', marginTop: '4px', textAlign: 'left' }}>⚠️ {confirmError}</div>}
          </div>

          <button type="submit" className="btn-orange" disabled={loading} style={{ width: '100%', padding: '12px', fontSize: '14px', cursor: 'pointer' }}>
            {loading ? "Updating..." : "Save Password"}
          </button>
        </form>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 14. USER MANAGEMENT VIEW COMPONENT
// ----------------------------------------------------
export function UserManagementView({ state, navigateTo, openModal, closeModal, setModalContent }) {
  const [users, setUsers] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editUser, setEditUser] = useState(null);

  // Form states
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("Employee");
  const [department, setDepartment] = useState("Kraft Mill");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [permissions, setPermissions] = useState({
    approve_requests: false,
    manage_suppliers: false,
    view_logs: false,
    edit_orders: false
  });

  const [errors, setErrors] = useState({});

  const validateUserField = (field, value) => {
    let err = "";
    if (field === "name") {
      if (!value.trim()) {
        err = "Full Name is required.";
      } else {
        const nameRegex = /^[a-zA-Z\s.\-']+$/;
        if (!nameRegex.test(value.trim())) {
          err = "Full Name contains invalid characters.";
        }
      }
    } else if (field === "email") {
      if (!value.trim()) {
        err = "Email address is required.";
      } else {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value.trim())) {
          err = "Invalid email format.";
        } else {
          const duplicateEmail = users.some(u => u.email?.toLowerCase() === value.trim().toLowerCase() && u.id !== (editUser ? editUser.id : ''));
          if (duplicateEmail) {
            err = "Email address is already in use by another user.";
          }
        }
      }
    } else if (field === "phone") {
      if (!value.trim()) {
        err = "Phone number is required.";
      } else {
        if (!isValidIndianMobile(value)) {
          err = "Invalid Indian mobile number (must be a 10-digit number, optionally starting with +91).";
        }
      }
    }
    setErrors(prev => {
      const next = { ...prev };
      if (err) next[field] = err;
      else delete next[field];
      return next;
    });
  };

  const [activeDepts, setActiveDepts] = useState([]);

  const loadUsersAndDepts = async () => {
    const list = await apiService.getUsers();
    setUsers(list);
    const depts = await apiService.getDepartments();
    const active = depts.filter(d => !d.disabled);
    setActiveDepts(active);
  };

  useEffect(() => {
    loadUsersAndDepts();
  }, []);

  const handleTogglePerm = (perm) => {
    setPermissions(prev => ({
      ...prev,
      [perm]: !prev[perm]
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    
    const newErrors = {};
    if (!name.trim()) newErrors.name = "Full Name is required.";
    else {
      const nameRegex = /^[a-zA-Z\s.\-']+$/;
      if (!nameRegex.test(name.trim())) {
        newErrors.name = "Full Name contains invalid characters.";
      }
    }

    if (!email.trim()) newErrors.email = "Email address is required.";
    else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        newErrors.email = "Invalid email format.";
      } else {
        const duplicateEmail = users.some(u => u.email?.toLowerCase() === email.trim().toLowerCase() && u.id !== (editUser ? editUser.id : ''));
        if (duplicateEmail) {
          newErrors.email = "Email address is already in use by another user.";
        }
      }
    }

    if (!phone.trim()) newErrors.phone = "Phone number is required.";
    else {
      if (!isValidIndianMobile(phone)) {
        newErrors.phone = "Invalid Indian mobile number (must be a 10-digit number, optionally starting with +91).";
      }
    }

    if (!username.trim() && !editUser) {
      newErrors.username = "Username is required.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      state.showToast("Validation Error", "Please resolve all validation errors before saving.", "success");
      return;
    }

    try {
      const cleanName = (name || "").trim();
      const cleanEmail = (email || "").trim();
      const cleanPhone = (phone || "").trim();
      const cleanUsername = (username || "").trim();
      const cleanPassword = (password || "").trim();

      if (editUser) {
        // Edit User
        const updated = {
          ...editUser,
          name: cleanName,
          role,
          department,
          email: cleanEmail,
          phone: cleanPhone,
          permissions: role === "Sub Admin" ? permissions : {}
        };
        if (cleanPassword) {
          // Send the plaintext password to the server over the authenticated
          // request - it hashes with bcrypt there. The client never computes
          // or stores password hashes itself.
          updated.newPassword = cleanPassword;
          updated.mustChangePassword = true;
        }
        await apiService.saveUser(updated);
        state.logEvent("Edited User Account", editUser.username, cleanUsername, `Main Admin updated user settings for ${cleanUsername}.`);
        
        setModalContent(
          <div style={{ textAlign: 'center' }}>
            <p style={{ color: 'var(--status-green)', fontWeight: 'bold' }}>✓ Success</p>
            <p>User details updated successfully.{cleanPassword ? " The password was updated." : ""}</p>
            <button className="btn-dark" onClick={closeModal} style={{ cursor: 'pointer' }}>Close</button>
          </div>,
          "User Updated"
        );
        openModal();
      } else {
        // Create User
        const newUser = {
          id: `usr-${Date.now()}`,
          username: cleanUsername,
          name: cleanName,
          role,
          department,
          email: cleanEmail,
          phone: cleanPhone,
          disabled: false,
          permissions: role === "Sub Admin" ? permissions : {}
        };
        const tempPassword = await apiService.createUser(newUser, cleanPassword);
        
        // Show in-app modal instead of browser alert()
        setModalContent(
          <div style={{ textAlign: 'left' }}>
            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '12px', padding: '16px', marginBottom: '16px' }}>
              <h4 style={{ color: '#16a34a', margin: 0, fontSize: '15px', fontWeight: 'bold' }}>✓ User Created Successfully!</h4>
            </div>
            <p style={{ fontSize: '13px', lineHeight: '1.5', color: 'var(--text-main)' }}>
              Please share these temporary credentials with the employee. They will be forced to change their password upon their first login.
            </p>
            <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '14px', margin: '14px 0' }}>
              <div style={{ marginBottom: '8px' }}><b>Username:</b> {username}</div>
              <div style={{ marginBottom: '8px' }}><b>Temporary Password:</b> <code style={{ fontSize: '14px', background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px', color: '#dc2626', fontWeight: 'bold' }}>{tempPassword}</code></div>
            </div>
            <button className="btn-dark" onClick={closeModal} style={{ width: '100%', cursor: 'pointer' }}>Close</button>
          </div>,
          "Temporary Credentials"
        );
        openModal();

        state.logEvent("Created User Account", "None", username, `Main Admin created account for ${username} with role ${role}.`);
      }

      // Reset & Reload
      setErrors({});
      setShowAddForm(false);
      setEditUser(null);
      setUsername("");
      setName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setRole("Employee");
      setDepartment(activeDepts.length > 0 ? activeDepts[0].name : "");
      setPermissions({
        approve_requests: false,
        manage_suppliers: false,
        view_logs: false,
        edit_orders: false
      });
      loadUsersAndDepts();
    } catch (err) {
      setModalContent(
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: 'var(--status-red)', fontWeight: 'bold' }}>Error</p>
          <p>{err.message || "Failed to save user account."}</p>
          <button className="btn-dark" onClick={closeModal} style={{ cursor: 'pointer' }}>Close</button>
        </div>,
        "Error"
      );
      openModal();
    }
  };

  const handleEdit = (u) => {
    setErrors({});
    setEditUser(u);
    setUsername(u.username);
    setName(u.name);
    setRole(u.role);
    setDepartment(u.department || (activeDepts.length > 0 ? activeDepts[0].name : ""));
    setEmail(u.email || "");
    setPhone(u.phone || "");
    setPassword("");
    setPermissions(u.permissions || {
      approve_requests: false,
      manage_suppliers: false,
      view_logs: false,
      edit_orders: false
    });
    setShowAddForm(true);
  };

  const handleToggleDisable = async (u) => {
    if (u.role === "Main Admin") {
      setModalContent(
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: 'var(--status-red)', fontWeight: 'bold' }}>Constraint</p>
          <p>Main Admin cannot be disabled.</p>
          <button className="btn-dark" onClick={closeModal} style={{ cursor: 'pointer' }}>Close</button>
        </div>,
        "Constraint Alert"
      );
      openModal();
      return;
    }
    const updated = {
      ...u,
      disabled: !u.disabled
    };
    await apiService.saveUser(updated);
    state.logEvent(u.disabled ? "Enabled User Account" : "Disabled User Account", u.username, u.username, `Main Admin toggled account state.`);
    loadUsersAndDepts();
  };

  const handleResetPassword = (u) => {
    const defaultPass = `alagiri${u.username.toLowerCase()}`;

    const handleConfirmReset = async () => {
      const inputEl = document.getElementById("reset-pass-input");
      const customPassword = inputEl ? inputEl.value : "";
      const finalPassword = customPassword.trim() || defaultPass;
      try {
        const generated = await apiService.resetUserPassword(u.id, finalPassword);
        state.logEvent("Reset User Password", u.username, u.username, `Main Admin reset password for ${u.username}.`);
        
        loadUsersAndDepts();
        
        setModalContent(
          <div style={{ textAlign: 'left' }}>
            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '12px', padding: '16px', marginBottom: '16px' }}>
              <h4 style={{ color: '#16a34a', margin: 0, fontSize: '15px', fontWeight: 'bold' }}>✓ Password Reset Successfully</h4>
            </div>
            <p style={{ fontSize: '13px', lineHeight: '1.5', color: 'var(--text-main)' }}>
              The password for <b>{u.name}</b> has been reset successfully. They will be required to change it on their next login.
            </p>
            <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '14px', margin: '14px 0' }}>
              <div style={{ marginBottom: '8px' }}><b>Username:</b> {u.username}</div>
              <div style={{ marginBottom: '8px' }}><b>Temporary Password:</b> <code style={{ fontSize: '14px', background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px', color: '#dc2626', fontWeight: 'bold' }}>{generated}</code></div>
            </div>
            <button className="btn-dark" onClick={closeModal} style={{ width: '100%', cursor: 'pointer' }}>Close</button>
          </div>,
          "Password Reset Success"
        );
      } catch (err) {
        state.showToast("Error", err.message || "Failed to reset password.", "success");
      }
    };

    setModalContent(
      <div style={{ textAlign: 'left' }}>
        <p style={{ fontSize: '13px', marginBottom: '16px' }}>
          Enter the new custom password for <b>{u.name}</b>. This will force them to change it on their next login.
        </p>
        <div className="form-group" style={{ marginBottom: '16px' }}>
          <label>New Password</label>
          <input 
            id="reset-pass-input"
            type="text" 
            className="form-control" 
            defaultValue=""
            placeholder="Enter new custom password..." 
            style={{ cursor: 'text' }}
          />
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            className="btn-dark" 
            style={{ flex: 1, backgroundColor: '#4B5563', marginBottom: 0, cursor: 'pointer' }} 
            onClick={closeModal}
          >
            Cancel
          </button>
          <button 
            className="btn-orange" 
            style={{ flex: 1.5, cursor: 'pointer' }}
            onClick={handleConfirmReset}
          >
            Reset Password
          </button>
        </div>
      </div>,
      "Reset Password"
    );
    openModal();
  };

  const renderUserForm = () => {
    return (
      <form onSubmit={handleSave}>
        <div className="form-group">
          <label>Username</label>
          <input type="text" className="form-control" value={username} onChange={e => setUsername(e.target.value)} disabled={!!editUser} required autoComplete="new-username" style={{ cursor: editUser ? 'not-allowed' : 'text', border: errors.username ? '1.5px solid var(--status-red)' : '1px solid var(--border-color)' }} />
          {errors.username && <div style={{ color: 'var(--status-red)', fontSize: '11px', marginTop: '4px', textAlign: 'left' }}>{errors.username}</div>}
        </div>

        <div className="form-group">
          <label>Full Name</label>
          <input type="text" className="form-control" value={name} onChange={e => { setName(e.target.value); validateUserField("name", e.target.value); }} required style={{ cursor: 'text', border: errors.name ? '1.5px solid var(--status-red)' : '1px solid var(--border-color)' }} />
          {errors.name && <div style={{ color: 'var(--status-red)', fontSize: '11px', marginTop: '4px', textAlign: 'left' }}>{errors.name}</div>}
        </div>

        <div className="form-group">
          <label>Email Address</label>
          <input type="email" className="form-control" placeholder="e.g. employee@company.com" value={email} onChange={e => { setEmail(e.target.value); validateUserField("email", e.target.value); }} required style={{ cursor: 'text', border: errors.email ? '1.5px solid var(--status-red)' : '1px solid var(--border-color)' }} />
          {errors.email && <div style={{ color: 'var(--status-red)', fontSize: '11px', marginTop: '4px', textAlign: 'left' }}>{errors.email}</div>}
        </div>

        <div className="form-group">
          <label>Phone Number</label>
          <input type="tel" className="form-control" placeholder="e.g. 9876543210 or +919876543210" value={phone} onChange={e => { setPhone(e.target.value); validateUserField("phone", e.target.value); }} required style={{ cursor: 'text', border: errors.phone ? '1.5px solid var(--status-red)' : '1px solid var(--border-color)' }} />
          {errors.phone && <div style={{ color: 'var(--status-red)', fontSize: '11px', marginTop: '4px', textAlign: 'left' }}>{errors.phone}</div>}
          {(role === "Main Admin" || role === "Sub Admin") && (
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', textAlign: 'left' }}>
              Used for the daily WhatsApp summary
            </div>
          )}
        </div>

        {!editUser && (
          <div className="form-group">
            <label>Password (Optional)</label>
            <input 
              type="password" 
              className="form-control" 
              placeholder="Leave blank for default (alagiri + username)" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              autoComplete="new-password"
              style={{ cursor: 'text' }} 
            />
          </div>
        )}

        <div className="form-row">
          <div className="form-group">
            <label>Role</label>
            <select className="form-control" value={role} onChange={e => setRole(e.target.value)} style={{ cursor: 'pointer' }}>
              <option value="Employee">Employee</option>
              <option value="Sub Admin">Sub Admin</option>
            </select>
          </div>
          <div className="form-group">
            <label>Department</label>
            <SearchSelect
              value={department}
              onChange={v => setDepartment(v)}
              options={activeDepts.map(d => ({ value: d.name, label: d.name }))}
              placeholder="Select department"
              searchPlaceholder="Search department..."
              ariaLabel="Department"
            />
          </div>
        </div>

        {role === "Sub Admin" && (
          <div style={{ marginTop: '16px', marginBottom: '16px' }}>
            <label style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Configurable Permissions</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '8px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
                <input type="checkbox" checked={permissions.approve_requests} onChange={() => handleTogglePerm('approve_requests')} style={{ cursor: 'pointer', width: '18px', height: '18px' }} />
                <span>Can Approve Requests</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
                <input type="checkbox" checked={permissions.manage_suppliers} onChange={() => handleTogglePerm('manage_suppliers')} style={{ cursor: 'pointer', width: '18px', height: '18px' }} />
                <span>Can Manage Suppliers</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
                <input type="checkbox" checked={permissions.view_logs} onChange={() => handleTogglePerm('view_logs')} style={{ cursor: 'pointer', width: '18px', height: '18px' }} />
                <span>Can View Audit Logs</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
                <input type="checkbox" checked={permissions.edit_orders} onChange={() => handleTogglePerm('edit_orders')} style={{ cursor: 'pointer', width: '18px', height: '18px' }} />
                <span>Can Edit Order Timelines</span>
              </label>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
          <button type="button" className="btn-dark" style={{ flex: 1, backgroundColor: '#4B5563', marginBottom: 0 }} onClick={() => { setShowAddForm(false); setEditUser(null); }}>Cancel</button>
          <button type="submit" className="btn-orange" style={{ flex: 1.5 }}>Save Account</button>
        </div>
      </form>
    );
  };

  return (
    <div>
      <header className="app-header">
        <div className="header-left">
          <button className="back-btn" onClick={() => navigateTo('#settings')} style={{ cursor: 'pointer' }}>
            <Icons.Back />
          </button>
          <h1 style={{ fontSize: '18px' }}>User Management</h1>
        </div>
        <div className="header-right">
          <button className="btn-orange" style={{ padding: '6px 12px', fontSize: '12px', cursor: 'pointer' }} onClick={() => {
            setErrors({});
            setEditUser(null);
            setUsername("");
            setName("");
            setRole("Employee");
            setDepartment(activeDepts.length > 0 ? activeDepts[0].name : "");
            setEmail("");
            setPhone("");
            setPermissions({
              approve_requests: false,
              manage_suppliers: false,
              view_logs: false,
              edit_orders: false
            });
            setShowAddForm(true);
          }}>
            Add User
          </button>
        </div>
      </header>

      <div style={{ paddingTop: '10px' }}>
        {showAddForm && !editUser ? (
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', padding: '20px', textAlign: 'left', marginBottom: '20px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '16px' }}>
              Create New Account
            </h3>
            {renderUserForm()}
          </div>
        ) : null}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {users.filter(u => u.role !== "Main Admin").map(u => {
            const isEditingThisUser = editUser && editUser.id === u.id;
            return (
              <div key={u.id} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', padding: '16px', textAlign: 'left', opacity: u.disabled ? 0.6 : 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                    {/* Left Side: [Profile Icon] Name on one line, user details below the name */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                        <UserAvatar user={u} size={36} />
                        <div style={{ fontWeight: '800', fontSize: '15px', color: 'var(--text-main)', lineHeight: '1.25', minWidth: 0, wordBreak: 'break-word' }}>
                          {u.name}
                        </div>
                      </div>
                      <div style={{ paddingLeft: '44px', fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px', lineHeight: '1.4', wordBreak: 'break-word' }}>
                        <div>@{u.username}</div>
                        <div>{u.role}{u.department ? ` / ${u.department}` : ''}</div>
                      </div>
                    </div>

                    {/* Right Side: [Disable] [Edit] on top, [Reset Password] below */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'stretch', flexShrink: 0, width: '136px' }}>
                      {/* Row 1: Disable | Edit */}
                      <div style={{ display: 'flex', gap: '6px' }}>
                        {u.role !== "Main Admin" && (
                          <button
                            className={u.disabled ? "btn-outlined-icon-power-green" : "btn-outlined-icon-power-red"}
                            onClick={() => handleToggleDisable(u)}
                            style={{
                              backgroundColor: 'transparent',
                              color: u.disabled ? 'var(--status-green)' : 'var(--status-red)',
                              border: u.disabled ? '1px solid var(--status-green)' : '1px solid var(--status-red)',
                              borderRadius: '6px',
                              padding: '0 6px',
                              fontSize: '11px',
                              fontWeight: '700',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '4px',
                              height: '30px',
                              flex: '1 1 0',
                              minWidth: 0,
                              boxSizing: 'border-box',
                              transition: 'all 0.2s'
                            }}
                          >
                            {u.disabled ? <Icons.Check size={12} style={{ flexShrink: 0 }} /> : <Icons.Ban size={12} style={{ flexShrink: 0 }} />}
                            <span>{u.disabled ? 'Enable' : 'Disable'}</span>
                          </button>
                        )}
                        <button
                          className="btn-outlined-icon-dark"
                          onClick={() => handleEdit(u)}
                          style={{
                            backgroundColor: 'transparent',
                            color: 'var(--dark-charcoal)',
                            border: '1px solid var(--dark-charcoal)',
                            borderRadius: '6px',
                            padding: '0 6px',
                            fontSize: '11px',
                            fontWeight: '700',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '4px',
                            height: '30px',
                            flex: '1 1 0',
                            minWidth: 0,
                            boxSizing: 'border-box',
                            transition: 'all 0.2s'
                          }}
                        >
                          <Icons.Edit size={12} style={{ flexShrink: 0 }} />
                          <span>Edit</span>
                        </button>
                      </div>

                      {/* Row 2: Reset Password (Full Width) */}
                      <button
                        onClick={() => handleResetPassword(u)}
                        style={{
                          backgroundColor: '#0D6EFD',
                          color: '#FFFFFF',
                          border: '1px solid #0D6EFD',
                          borderRadius: '6px',
                          padding: '0 4px',
                          fontSize: '11px',
                          fontWeight: '700',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          height: '30px',
                          width: '100%',
                          boxSizing: 'border-box',
                          transition: 'all 0.2s',
                          whiteSpace: 'nowrap'
                        }}
                        title="Reset Password"
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#0b5ed7'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#0D6EFD'}
                      >
                        <span>Reset Password</span>
                      </button>
                    </div>
                  </div>
                </div>

                {isEditingThisUser && (
                  <div style={{ background: 'var(--card-bg)', border: '2px solid var(--primary-orange)', borderRadius: 'var(--border-radius-md)', padding: '20px', textAlign: 'left', marginTop: '-4px', marginBottom: '12px', boxShadow: 'var(--shadow-md)' }}>
                    <h3 style={{ fontSize: '15px', fontWeight: '800', marginBottom: '14px', color: 'var(--primary-orange)' }}>
                      Edit User Details: {u.name}
                    </h3>
                    {renderUserForm()}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// AVATAR COLOR PALETTE (app brand colours only)
// ----------------------------------------------------
// `initialsBg` is what the initials avatar uses and `swatch` the colour shown
// in the editor / preset icons - kept exactly as they were for Orange, which
// the client approved as-is.
const AVATAR_COLORS = [
  { id: "yellow", name: "Yellow", initialsBg: "#F3C82A", swatch: "#F3C82A", text: "#232120" },
  { id: "black", name: "Black", initialsBg: "#232120", swatch: "#232120", text: "#ffffff" },
  { id: "orange", name: "Orange", initialsBg: "var(--primary-orange, #ea580c)", swatch: "#ea580c", text: "#ffffff" },
  { id: "darkbrown", name: "Dark Brown", initialsBg: "#5C3A21", swatch: "#5C3A21", text: "#ffffff" }
];

// Maps any stored value (older saves used hex codes, "white", etc.) onto one
// of the four palette ids; anything outside the palette shows as Orange.
const normalizeAvatarColor = (value) => {
  const key = String(value || "").toLowerCase().replace(/[\s_-]+/g, "");
  if (key === "#e67e35" || key === "#ea580c") return "orange";
  if (key === "#232120" || key === "#1b1b1f") return "black";
  if (key === "#f3c82a") return "yellow";
  if (key === "#5c3a21" || key === "brown") return "darkbrown";
  return AVATAR_COLORS.some(c => c.id === key) ? key : "orange";
};

const getAvatarColor = (value) => AVATAR_COLORS.find(c => c.id === normalizeAvatarColor(value));

// ----------------------------------------------------
// 15. USER AVATAR HELPER COMPONENT
// ----------------------------------------------------
export function UserAvatar({ user, size = 40 }) {
  if (!user) return null;
  
  if (user.avatar && typeof user.avatar === 'string' && (user.avatar.startsWith("data:") || user.avatar.startsWith("http")) && !user.avatar.includes("dicebear.com")) {
    return (
      <img
        src={user.avatar}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '50%',
          objectFit: 'cover',
          border: '1.5px solid var(--border-color)',
          flexShrink: 0
        }}
        alt="Avatar"
      />
    );
  }

  // Get initials
  const initials = user.name
    ? user.name.trim().split(/\s+/).map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : (user.username ? user.username.slice(0, 1).toUpperCase() : "U");

  // Profile colour: one of Yellow / Black / Orange / Dark Brown
  const color = getAvatarColor(user.profileColor || user.avatarColor);
  const bgColor = color.initialsBg;
  const textColor = color.text;
  const borderColor = color.id === "orange" ? "1.5px solid rgba(0,0,0,0.1)" : "1.5px solid rgba(0,0,0,0.15)";

  return (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '50%',
        backgroundColor: bgColor,
        color: textColor,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: '700',
        fontSize: `${Math.round(size * 0.42)}px`,
        border: borderColor,
        userSelect: 'none',
        flexShrink: 0,
        boxSizing: 'border-box'
      }}
    >
      {initials}
    </div>
  );
}

// ----------------------------------------------------
// 16. AVATAR / PROFILE COLOR EDITOR DRAWER COMPONENT
// ----------------------------------------------------
export function AvatarEditor({ user, onSave, onClose, initialEditingName = false, initialEditingPhone = false }) {
  const [editName, setEditName] = useState(user.name || "");
  const [isEditingName, setIsEditingName] = useState(initialEditingName);
  const [nameError, setNameError] = useState("");
  const nameInputRef = useRef(null);
  const [phone, setPhone] = useState(user.phone || "");
  const [phoneError, setPhoneError] = useState("");
  const phoneInputRef = useRef(null);
  const initialColor = normalizeAvatarColor(user.profileColor || user.avatarColor);
  const [selectedColor, setSelectedColor] = useState(initialColor);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isEditingName && nameInputRef.current) {
      nameInputRef.current.focus();
      nameInputRef.current.select();
    } else if (initialEditingPhone && phoneInputRef.current) {
      phoneInputRef.current.focus();
      phoneInputRef.current.select();
    }
  }, [isEditingName, initialEditingPhone]);

  const [selectedIcon, setSelectedIcon] = useState(() => {
    if (user.avatar && typeof user.avatar === 'string' && user.avatar.startsWith('data:image/svg')) {
      const decoded = decodeURIComponent(user.avatar);
      for (const icon of ["🤖", "🦊", "🦉", "🐯", "👷"]) {
        if (decoded.includes(icon) || user.avatar.includes(icon)) return icon;
      }
    }
    return null;
  });

  const [customPhoto, setCustomPhoto] = useState(() => {
    if (
      user.avatar &&
      typeof user.avatar === 'string' &&
      !user.avatar.startsWith('data:image/svg') &&
      !user.avatar.includes('<svg') &&
      !user.avatar.includes('dicebear.com')
    ) {
      return user.avatar;
    }
    return "";
  });

  // Yellow | Black | Orange | Dark Brown - the only avatar colours offered.
  const colorOptions = AVATAR_COLORS.map(c => ({
    id: c.id,
    name: c.name,
    bg: c.swatch,
    text: c.text,
    border: `1.5px solid ${c.swatch}`
  }));

  const presetIcons = ["🤖", "🦊", "🦉", "🐯", "👷"];

  const buildPresetSvg = (icon, color) => {
    const fill = getAvatarColor(color).swatch;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="${fill}" stroke="none" stroke-width="0"/><text x="50" y="62" font-size="38" text-anchor="middle" dominant-baseline="middle">${icon}</text></svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  };

  const currentAvatar = customPhoto
    ? customPhoto
    : (selectedIcon ? buildPresetSvg(selectedIcon, selectedColor) : "");

  const handleColorChange = (newColor) => {
    setSelectedColor(newColor);
    if (customPhoto) {
      setCustomPhoto("");
    }
  };

  const handleSelectPreset = (icon) => {
    setCustomPhoto("");
    if (selectedIcon === icon) {
      setSelectedIcon(null);
    } else {
      setSelectedIcon(icon);
    }
  };

  const handleReset = () => {
    setCustomPhoto("");
    setSelectedIcon(null);
  };

  // A phone camera photo is several MB as base64. Saved as-is it overflowed the
  // browser's storage for the cached session (so the change looked unsaved and
  // the next reload logged the user out). An avatar only needs ~256px.
  const resizeAvatarPhoto = (dataUrl) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const MAX = 256;
      const scale = Math.min(1, MAX / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => reject(new Error("This image could not be read. Please choose a JPG or PNG photo."));
    img.src = dataUrl;
  });

  const [photoError, setPhotoError] = useState("");

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPhotoError("");
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const resized = await resizeAvatarPhoto(reader.result);
        setSelectedIcon(null);
        setCustomPhoto(resized);
      } catch (err) {
        setPhotoError(err.message);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (isSaving) return;
    const trimmed = editName.trim();
    if (!trimmed) {
      setNameError("Profile name cannot be empty.");
      setIsEditingName(true);
      return;
    }
    let cleanPhone = (phone || "").trim();
    if (cleanPhone) {
      if (!isValidIndianMobile(cleanPhone)) {
        setPhoneError("Invalid Indian mobile number (must be a 10-digit number, optionally starting with +91).");
        return;
      }
      const digits = cleanPhone.replace(/\D/g, '');
      cleanPhone = `91${digits.slice(-10)}`;
    }

    const finalAvatar = customPhoto
      ? customPhoto
      : (selectedIcon ? buildPresetSvg(selectedIcon, selectedColor) : "");

    setIsSaving(true);
    try {
      await onSave({
        ...user,
        name: trimmed,
        phone: cleanPhone,
        avatar: finalAvatar,
        avatarColor: selectedColor,
        profileColor: selectedColor
      });
    } finally {
      setIsSaving(false);
    }
  };

  const previewUser = {
    ...user,
    name: editName.trim() || user.name,
    avatar: currentAvatar,
    avatarColor: selectedColor,
    profileColor: selectedColor
  };

  return (
    <div style={{ textAlign: 'left' }}>
      {/* Live Avatar Preview with Name and Edit Option */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '12px 0 16px', borderBottom: '1px solid var(--border-color)', marginBottom: '18px' }}>
        <div style={{ position: 'relative' }}>
          <UserAvatar user={previewUser} size={80} />
        </div>
        <div style={{ marginTop: '10px', textAlign: 'center', width: '100%' }}>
          {isEditingName ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', maxWidth: '280px', width: '100%', margin: '0 auto' }}>
                <input
                  ref={nameInputRef}
                  type="text"
                  className="form-control"
                  value={editName}
                  onChange={e => { setEditName(e.target.value); if (nameError) setNameError(""); }}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (editName.trim()) {
                        setIsEditingName(false);
                        setNameError("");
                      } else {
                        setNameError("Profile name cannot be empty.");
                      }
                    }
                  }}
                  placeholder="Enter profile name"
                  style={{
                    textAlign: 'center',
                    fontWeight: '700',
                    fontSize: '15px',
                    padding: '6px 12px',
                    height: '38px',
                    borderRadius: '8px',
                    border: nameError ? '1.5px solid var(--status-red)' : '1.5px solid var(--primary-orange)',
                    background: 'var(--card-bg, #fff)'
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (editName.trim()) {
                      setIsEditingName(false);
                      setNameError("");
                    } else {
                      setNameError("Profile name cannot be empty.");
                    }
                  }}
                  style={{
                    height: '38px',
                    padding: '0 12px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: 'var(--primary-orange)',
                    color: '#fff',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: 'pointer',
                    flexShrink: 0
                  }}
                  title="Done editing name"
                >
                  Done
                </button>
              </div>
              {nameError && <div style={{ color: 'var(--status-red)', fontSize: '11px' }}>{nameError}</div>}
            </div>
          ) : (
            <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              <span 
                onClick={() => setIsEditingName(true)}
                style={{ fontWeight: '800', fontSize: '16px', color: 'var(--text-main)', cursor: 'pointer' }}
                title="Click to edit name"
              >
                {editName.trim() || user.name || "User"}
              </span>
              <button
                type="button"
                onClick={() => setIsEditingName(true)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '2px 4px',
                  color: 'var(--primary-orange)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '4px'
                }}
                title="Edit Name"
                aria-label="Edit Profile Name"
              >
                <Icons.Edit size={16} />
              </button>
            </div>
          )}
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
            {user.role || "Role"} • Profile Preview
          </div>
        </div>
      </div>

      {/* Phone Number */}
      <div className="form-group" style={{ marginBottom: '18px' }}>
        <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-main)', marginBottom: '6px', display: 'block' }}>
          Phone Number
        </label>
        <input
          ref={phoneInputRef}
          type="tel"
          className="form-control"
          placeholder="e.g. 9876543210 or +919876543210"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            if (phoneError) setPhoneError("");
          }}
          style={{ cursor: 'text', border: phoneError ? '1.5px solid var(--status-red)' : '1px solid var(--border-color)' }}
        />
        {phoneError && <div style={{ color: 'var(--status-red)', fontSize: '11px', marginTop: '4px' }}>{phoneError}</div>}
        {(user.role === 'Main Admin' || user.role === 'Sub Admin') && (
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
            Used for the daily WhatsApp summary
          </div>
        )}
      </div>

      {/* Avatar Color Selection */}
      <div className="form-group" style={{ marginBottom: '18px' }}>
        <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-main)', marginBottom: '8px', display: 'block' }}>
          Avatar Color
        </label>
        <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px', lineHeight: '1.4' }}>
          Select one of the MillMate brand colors for your avatar.
        </p>

        {/* 4 Colors: Yellow | Black | Orange | Dark Brown */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '8px' }}>
          {colorOptions.map((opt) => {
            const isSelected = (selectedColor || "").toLowerCase() === opt.id.toLowerCase();
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleColorChange(opt.id)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: 0,
                  padding: '10px 4px',
                  borderRadius: '12px',
                  backgroundColor: isSelected ? 'rgba(230, 126, 53, 0.08)' : 'var(--card-bg)',
                  border: isSelected ? '2px solid var(--primary-orange)' : '1.5px solid var(--border-color)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  position: 'relative',
                  outline: 'none',
                  boxShadow: isSelected ? '0 2px 8px rgba(230, 126, 53, 0.2)' : 'none'
                }}
              >
                {/* Visual Swatch Circle */}
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    backgroundColor: opt.bg,
                    border: opt.border,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '6px',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                    position: 'relative'
                  }}
                >
                  {isSelected && (
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke={opt.text} strokeWidth="3">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </div>

                {/* Color Label */}
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: isSelected ? '800' : '600',
                    color: isSelected ? 'var(--primary-orange)' : 'var(--text-main)',
                    textAlign: 'center',
                    lineHeight: '1.2'
                  }}
                >
                  {opt.name}
                </span>

                {/* Selected Pill Badge */}
                {isSelected && (
                  <span
                    style={{
                      marginTop: '3px',
                      fontSize: '10px',
                      fontWeight: '700',
                      color: 'var(--primary-orange)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.4px'
                    }}
                  >
                    Selected
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Preset Avatars */}
      <div className="form-group" style={{ marginBottom: '18px' }}>
        <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-main)', marginBottom: '8px', display: 'block' }}>
          Preset Avatars
        </label>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', marginTop: '6px' }}>
          {presetIcons.map((icon, idx) => {
            const presetUrl = buildPresetSvg(icon, selectedColor);
            const isSelected = selectedIcon === icon;
            return (
              <img
                key={idx}
                src={presetUrl}
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  cursor: 'pointer',
                  border: isSelected ? '3px solid var(--primary-orange)' : '1.5px solid var(--border-color)',
                  padding: '2px',
                  boxShadow: isSelected ? '0 2px 8px rgba(230, 126, 53, 0.25)' : 'none',
                  transition: 'all 0.2s ease',
                  backgroundColor: 'var(--card-bg)'
                }}
                onClick={() => handleSelectPreset(icon)}
                alt={`Preset ${icon}`}
              />
            );
          })}
          <button
            type="button"
            className="btn-dark"
            style={{
              height: '44px',
              padding: '0 14px',
              borderRadius: '22px',
              fontSize: '12px',
              fontWeight: '700',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#f3f4f6',
              border: '1.5px solid #d1d5db',
              color: '#374151',
              cursor: 'pointer',
              marginBottom: 0
            }}
            onClick={handleReset}
          >
            Reset
          </button>
        </div>
      </div>

      {/* Upload Custom Picture */}
      <div className="form-group" style={{ marginBottom: '18px' }}>
        <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-main)', marginBottom: '8px', display: 'block' }}>
          Upload Custom Picture
        </label>
        <div className="lr-upload-box" style={{ cursor: 'pointer', margin: 0 }}>
          <div className="lr-text-primary">Choose Photo File</div>
          <input type="file" accept="image/*" onChange={handleFileUpload} style={{ cursor: 'pointer' }} />
          <span className="badge-view-lr">Browse</span>
        </div>
        {photoError && <div style={{ color: 'var(--status-red)', fontSize: '11px', marginTop: '6px' }}>{photoError}</div>}
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
        <button
          type="button"
          className="btn-dark"
          style={{ flex: 1, backgroundColor: '#4B5563', marginBottom: 0, cursor: 'pointer' }}
          onClick={onClose}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn-orange"
          style={{ flex: 1.5, cursor: isSaving ? 'not-allowed' : 'pointer', marginBottom: 0, opacity: isSaving ? 0.7 : 1 }}
          onClick={handleSave}
          disabled={isSaving}
        >
          {isSaving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 11. BRANDING & AUTOMATION PANEL VIEW COMPONENT
// ----------------------------------------------------
export function AutomationPanel({ state, navigateTo }) {
  const [appName, setAppName] = useState(state.branding.appName);
  const [logoText, setLogoText] = useState(state.branding.logoText);
  const [companyName, setCompanyName] = useState(state.branding.companyName);
  const [primaryColor, setPrimaryColor] = useState(state.branding.primaryColor);
  const [bgColor, setBgColor] = useState(state.branding.backgroundColor);
  const [apiBaseUrl, setApiBaseUrl] = useState(localStorage.getItem("pms_api_base_url") || "");

  const handleApplyBranding = () => {
    if (!appName || !logoText || !companyName) {
      state.showToast("Required Fields", "App name, Logo, and Company are required.", "success");
      return;
    }

    const updated = {
      ...state.branding,
      appName,
      logoText,
      companyName,
      primaryColor,
      primaryColorHover: primaryColor,
      backgroundColor: bgColor
    };

    state.updateBranding(updated);
    localStorage.setItem("pms_api_base_url", apiBaseUrl);
    state.logEvent("Updated Branding & API Settings", "Custom config", appName, `Branding updated: ${appName}. Backend API URL override: ${apiBaseUrl || '(none - using build default)'}`);
    state.showToast("Success", "Branding settings saved successfully.", "success");
    navigateTo('#settings');
  };

  return (
    <div>
      <header className="app-header">
        <div className="header-left">
          <button className="back-btn" onClick={() => navigateTo('#settings')}>
            <Icons.Back />
          </button>
          <h1 style={{ fontSize: '16px', whiteSpace: 'nowrap' }}>Branding & Automations</h1>
        </div>
      </header>

      <div style={{ paddingTop: '10px' }}>
        <div className="form-group">
          <label>App Name Placeholder</label>
          <input type="text" className="form-control" value={appName} onChange={e => setAppName(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Logo Text</label>
          <input type="text" className="form-control" value={logoText} onChange={e => setLogoText(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Company Name</label>
          <input type="text" className="form-control" value={companyName} onChange={e => setCompanyName(e.target.value)} />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Primary Theme (HEX)</label>
            <input type="color" className="form-control" value={primaryColor} onChange={e => setPrimaryColor(e.target.value)} style={{ height: '44px', padding: '4px' }} />
          </div>
          <div className="form-group">
            <label>BG Color (HEX)</label>
            <input type="color" className="form-control" value={bgColor} onChange={e => setBgColor(e.target.value)} style={{ height: '44px', padding: '4px' }} />
          </div>
        </div>

        <div className="form-group" style={{ marginTop: '16px' }}>
          <label>Backend API URL (this device only)</label>
          <input type="text" className="form-control" placeholder="https://your-backend.example.com/api" value={apiBaseUrl} onChange={e => setApiBaseUrl(e.target.value)} />
          <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px', lineHeight: '1.3' }}>
            *Include the /api suffix. Leave empty to use the URL baked in at build time (VITE_API_BASE_URL, or same-origin /api). Useful for pointing an already-installed mobile app at a different backend without rebuilding.
          </p>
        </div>

        <button className="btn-dark" onClick={handleApplyBranding} style={{ marginTop: '10px' }}>
          Apply Configuration
        </button>

        <div style={{ background: '#fff', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '12px', fontSize: '12px', lineHeight: '1.4', marginTop: '12px', textAlign: 'left' }}>
          <b>💡 System Note:</b> This app always talks to the real backend - there is no offline/simulated mode. This setting only overrides which backend URL this device uses.
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// DEPARTMENT MANAGEMENT VIEW COMPONENT
// ----------------------------------------------------
export function DepartmentManagementView({ state, navigateTo, openModal, closeModal, setModalContent }) {
  const [departments, setDepartments] = useState([]);
  const [newDeptName, setNewDeptName] = useState("");
  const [renameValue, setRenameValue] = useState("");
  const [editingDept, setEditingDept] = useState(null);

  const loadDepartments = async () => {
    const list = await apiService.getDepartments();
    setDepartments(list);
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    try {
      await apiService.addDepartment(newDeptName);
      setNewDeptName("");
      loadDepartments();
      state.showToast("Success", "Department added successfully.", "success");
    } catch (err) {
      state.showToast("Error", err.message, "success");
    }
  };

  const handleRenameSubmit = async (e) => {
    e.preventDefault();
    if (!editingDept || !renameValue.trim()) return;
    try {
      await apiService.renameDepartment(editingDept.name, renameValue);
      setEditingDept(null);
      setRenameValue("");
      loadDepartments();
      state.showToast("Success", "Department renamed successfully.", "success");
    } catch (err) {
      state.showToast("Error", err.message, "success");
    }
  };

  const handleToggleDisable = async (dept) => {
    try {
      await apiService.toggleDepartmentDisabled(dept.name);
      loadDepartments();
      state.showToast("Success", dept.disabled ? "Department enabled." : "Department disabled.", "success");
    } catch (err) {
      state.showToast("Error", err.message, "success");
    }
  };

  return (
    <div>
      <header className="app-header">
        <div className="header-left">
          <button className="back-btn" onClick={() => navigateTo('#settings')} style={{ cursor: 'pointer' }}>
            <Icons.Back />
          </button>
          <h1 style={{ fontSize: '18px' }}>Departments</h1>
        </div>
      </header>

      <div style={{ paddingTop: '10px', textAlign: 'left', paddingBottom: '80px' }}>
        {/* Add Form */}
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', padding: '16px', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: '800', marginBottom: '12px' }}>Add New Department</h3>
          <form onSubmit={handleAdd} style={{ display: 'flex', gap: '10px' }}>
            <input 
              type="text" 
              className="form-control" 
              placeholder="e.g. Finance" 
              value={newDeptName} 
              onChange={e => setNewDeptName(e.target.value)} 
              required 
              style={{ cursor: 'text', flex: 1 }} 
            />
            <button type="submit" className="btn-orange" style={{ width: 'auto', padding: '0 16px' }}>Add</button>
          </form>
        </div>

        {/* Rename Modal replacement overlay */}
        {editingDept && (
          <div style={{ background: 'var(--card-bg)', border: '2px solid var(--primary-orange)', borderRadius: 'var(--border-radius-md)', padding: '16px', marginBottom: '20px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: '800', marginBottom: '12px' }}>Rename: {editingDept.name}</h3>
            <form onSubmit={handleRenameSubmit} style={{ display: 'flex', gap: '10px' }}>
              <input 
                type="text" 
                className="form-control" 
                value={renameValue} 
                onChange={e => setRenameValue(e.target.value)} 
                required 
                style={{ cursor: 'text', flex: 1 }} 
              />
              <button type="button" className="btn-dark" onClick={() => setEditingDept(null)} style={{ width: 'auto', padding: '0 12px', marginBottom: 0 }}>Cancel</button>
              <button type="submit" className="btn-orange" style={{ width: 'auto', padding: '0 16px' }}>Save</button>
            </form>
          </div>
        )}

        {/* List of Departments */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {departments.map((dept, idx) => (
            <div key={idx} style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', padding: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: dept.disabled ? 0.6 : 1 }}>
              <div>
                <div style={{ fontWeight: '700', fontSize: '14px' }}>{dept.name}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Status: {dept.disabled ? '🔴 Disabled' : '🟢 Active'}</div>
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button 
                  className="btn-outlined-icon-edit"
                  onClick={() => { setEditingDept(dept); setRenameValue(dept.name); }}
                  style={{ backgroundColor: 'transparent', color: 'var(--primary-orange)', border: '1px solid var(--primary-orange)', borderRadius: '6px', padding: '4px 8px', fontSize: '11px', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', height: '26px' }}
                >
                  Rename
                </button>
                <button 
                  className={dept.disabled ? "btn-outlined-icon-power-green" : "btn-outlined-icon-power-red"}
                  onClick={() => handleToggleDisable(dept)}
                  style={{ backgroundColor: 'transparent', color: dept.disabled ? 'var(--status-green)' : 'var(--status-red)', border: dept.disabled ? '1px solid var(--status-green)' : '1px solid var(--status-red)', borderRadius: '6px', padding: '4px 8px', fontSize: '11px', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', height: '26px' }}
                >
                  {dept.disabled ? 'Enable' : 'Disable'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}


// ----------------------------------------------------
// WHATSAPP SUPPLIER CHAT TIMELINE VIEW
// ----------------------------------------------------
export function ViewChatView({ state, navigateTo, goBack, orderId }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  const req = state.requests.find(r => String(r.id).trim() === String(orderId).trim()) || {};
  const supplier = state.suppliers.find(s => s.id === req.supplierId) || {};
  const supplierPhone = supplier.whatsappNumber || supplier.phoneNumber || req.suggestedSupplierPhone || '';
  const supplierName = supplier.companyName || req.suggestedSupplier || 'Supplier';
  const poNumber = req.poNumber || req.id;

  const formatMessageText = (m) => {
    let text = (m.body || '').trim();
    if (!text) {
      if (m.type === 'document') return 'Supplier sent a document';
      if (m.type === 'image') return 'Supplier sent a photo';
      return 'Message received';
    }

    if (text === '[template:po_dispatch_request_v2]') {
      return `Purchase order ${poNumber} sent (PDF)`;
    }
    if (text === '[template:po_dispatch_day_reminder]') {
      return `Dispatch day reminder sent for ${poNumber}`;
    }
    if (text === '[template:po_dispatch_overdue]' || text === '[template:dispatch_overdue_reschedule]') {
      return `Overdue dispatch reminder sent for ${poNumber}`;
    }
    if (text === '[template:po_dispatch_date_pending]') {
      return `Pending dispatch date reminder sent for ${poNumber}`;
    }
    if (text.startsWith('[template:') && text.endsWith(']')) {
      return `Purchase order ${poNumber} update sent`;
    }

    if (text.startsWith('{') && text.endsWith('}')) {
      try {
        const parsed = JSON.parse(text);
        if (parsed.dispatch_date || parsed.date) {
          const raw = parsed.dispatch_date || parsed.date;
          try {
            const parts = String(raw).split('-');
            if (parts.length === 3) {
              const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
              return `Supplier selected dispatch date: ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;
            }
          } catch {}
          return `Supplier selected dispatch date: ${raw}`;
        }
        if (parsed.committed_date) {
          return `Supplier committed date: ${parsed.committed_date}`;
        }
      } catch {}
    }

    if (text === '[interactive]' || text === '[flow_reply]') {
      return 'Supplier selected dispatch date';
    }
    if (text === '[document]') {
      return 'Supplier sent a document';
    }
    if (text === '[image]') {
      return 'Supplier sent a photo';
    }

    return text;
  };

  useEffect(() => {
    if (!orderId) return;
    let isMounted = true;
    apiService.getWhatsAppMessages(orderId)
      .then(rows => {
        if (isMounted) {
          setMessages(Array.isArray(rows) ? rows : []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) setLoading(false);
      });
    return () => { isMounted = false; };
  }, [orderId]);

  return (
    <div>
      <header className="app-header">
        <div className="header-left">
          <button className="back-btn" onClick={() => (goBack || navigateTo)('#order-details?id=' + orderId)} style={{ cursor: 'pointer' }}>
            <Icons.Back />
          </button>
          <div>
            <h1 style={{ fontSize: '16px', margin: 0 }}>{supplierName}</h1>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {supplierPhone ? '+' + String(supplierPhone).replace(/\D/g, '') : 'WhatsApp Chat'} &bull; PO: {poNumber}
            </div>
          </div>
        </div>
        <div className="header-right">
          {supplierPhone && (
            <a
              href={'https://api.whatsapp.com/send?phone=' + String(supplierPhone).replace(/\D/g, '')}
              target="_blank"
              rel="noreferrer"
              style={{
                backgroundColor: 'var(--card-bg, #ffffff)',
                color: 'var(--text-main, #1B1B1F)',
                border: '1px solid var(--border-color, #E5E7EB)',
                borderRadius: '8px',
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: '700',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              Open via WhatsApp
            </a>
          )}
        </div>
      </header>

      <div style={{ padding: '16px', maxWidth: '600px', margin: '0 auto' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
            Loading WhatsApp messages...
          </div>
        ) : messages.length === 0 ? (
          <div style={{
            background: '#ffffff',
            borderRadius: '12px',
            padding: '30px 20px',
            textAlign: 'center',
            border: '1px solid var(--border-color)',
            color: 'var(--text-muted)'
          }}>
            <Icons.WhatsApp size={36} />
            <div style={{ fontWeight: '700', marginTop: '12px', color: 'var(--text-main)' }}>No WhatsApp messages yet</div>
            <div style={{ fontSize: '12px', marginTop: '4px' }}>
              Messages and status updates between Mill Mate and {supplierName} will appear here in real time.
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {messages.map((m) => {
              const isOutbound = m.direction === 'outbound';
              const time = m.created_at ? new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
              return (
                <div
                  key={m.id}
                  style={{
                    alignSelf: isOutbound ? 'flex-end' : 'flex-start',
                    maxWidth: '82%',
                    backgroundColor: isOutbound ? '#DCF8C6' : '#FFFFFF',
                    borderRadius: isOutbound ? '12px 12px 0 12px' : '12px 12px 12px 0',
                    padding: '10px 14px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                    border: '1px solid rgba(0,0,0,0.05)',
                    textAlign: 'left'
                  }}
                >
                  <div style={{ fontSize: '11px', fontWeight: '700', color: isOutbound ? '#15803d' : '#0284c7', marginBottom: '4px' }}>
                    {isOutbound ? 'Mill Mate (Outbound)' : supplierName}
                  </div>
                  <div style={{ fontSize: '13px', color: '#1f2937', whiteSpace: 'pre-wrap', wordBreak: 'break-word', lineHeight: '1.4' }}>
                    {formatMessageText(m)}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '4px', marginTop: '4px', fontSize: '10px', color: '#6b7280' }}>
                    <span>{time}</span>
                    {isOutbound && (
                      <span
                        style={{
                          color: m.status === 'read' ? '#0284c7' : m.status === 'failed' ? '#dc2626' : '#6b7280',
                          fontWeight: '700',
                          fontSize: '10px',
                          textTransform: 'capitalize',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '2px',
                          marginLeft: '2px'
                        }}
                      >
                        &bull; {m.status || 'sent'} {m.status === 'read' ? '✓✓' : m.status === 'delivered' ? '✓✓' : m.status === 'sent' ? '✓' : m.status === 'failed' ? '⚠️' : ''}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------
// COMPANY SETTINGS (Main Admin): subscription status, Company Profile
// (PO addresses, signatory, GSTIN, daily summary numbers) and the switch that
// lets Mill Mate support open the app for a while.
// ----------------------------------------------------
const STATE_LABELS = {
  internal: 'Active',
  trial: 'Free trial',
  active: 'Active',
  due: 'Payment due',
  expired: 'View-only (subscription ended)',
  suspended: 'Paused',
  cancelled: 'Cancelled'
};

// The built-in Alagiri addresses, shown as a starting point until the
// original company saves its own list.
const builtInAddressBook = () => Object.entries(COMPANY_ADDRESSES).map(([name, lines]) => ({
  name,
  group: /duplex/i.test(name) ? 'Alagiri Duplex' : 'Alagiri Paper Mill',
  lines
}));

const addressesToForm = (book) => (book || []).map(a => ({ name: a.name, group: a.group || a.name, lines: (a.lines || []).join('\n') }));

export function CompanySettingsView({ state, navigateTo, tenantInfo, refreshTenantInfo }) {
  const { showToast } = state;
  const profile = tenantInfo?.profile || {};
  const usingBuiltIn = !profile.addresses?.length && tenantInfo?.isDefault;
  const startBook = (info) => {
    const p = info?.profile || {};
    return addressesToForm(p.addresses?.length ? p.addresses : (info?.isDefault ? builtInAddressBook() : []));
  };

  const [addresses, setAddresses] = useState(() => startBook(tenantInfo));
  const [poSignatory, setPoSignatory] = useState(profile.poSignatory || '');
  const [gstin, setGstin] = useState(profile.gstin || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [email, setEmail] = useState(profile.email || '');
  const [saving, setSaving] = useState(false);
  const [supportBusy, setSupportBusy] = useState(false);

  // Fill the form once the company details arrive (direct link / reload).
  const loadedRef = useRef(!!tenantInfo);
  useEffect(() => {
    if (loadedRef.current || !tenantInfo) return;
    loadedRef.current = true;
    const p = tenantInfo.profile || {};
    setAddresses(startBook(tenantInfo));
    setPoSignatory(p.poSignatory || '');
    setGstin(p.gstin || '');
    setPhone(p.phone || '');
    setEmail(p.email || '');
  }, [tenantInfo]);

  useEffect(() => {
    if (!tenantInfo) refreshTenantInfo();
  }, []);

  const updateAddress = (index, field, value) => {
    setAddresses(prev => prev.map((a, i) => (i === index ? { ...a, [field]: value } : a)));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiService.saveCompanyProfile({
        addresses: addresses.map(a => ({ name: a.name.trim(), group: (a.group || '').trim() || a.name.trim(), lines: a.lines.split('\n') })),
        poSignatory,
        gstin,
        phone,
        email
      });
      await refreshTenantInfo();
      showToast('Saved', 'Company details updated. New POs will use them.', 'success');
    } catch (err) {
      showToast('Not saved', err.message || 'Could not save company details.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const setSupport = async (hours) => {
    setSupportBusy(true);
    try {
      await apiService.setSupportAccess(hours);
      await refreshTenantInfo();
      showToast(
        hours ? 'Support access on' : 'Support access off',
        hours ? `Mill Mate support can open your app for the next ${hours} hours.` : 'Mill Mate support can no longer open your app.',
        'success'
      );
    } catch (err) {
      showToast('Could not change support access', err.message || 'Please try again.', 'error');
    } finally {
      setSupportBusy(false);
    }
  };

  const card = { background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', padding: '16px', marginBottom: '16px' };
  const heading = { fontSize: '14px', fontWeight: '800', marginBottom: '12px' };
  const muted = { fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5 };
  const access = tenantInfo?.access;
  const supportUntil = tenantInfo?.supportAccessUntil ? new Date(tenantInfo.supportAccessUntil) : null;

  return (
    <div>
      <header className="app-header">
        <div className="header-left">
          <button className="back-btn" onClick={() => navigateTo('#settings')} style={{ cursor: 'pointer' }}>
            <Icons.Back />
          </button>
          <h1 style={{ fontSize: '18px' }}>Company</h1>
        </div>
      </header>

      <div style={{ paddingTop: '10px', textAlign: 'left', paddingBottom: '80px' }}>
        <div style={card}>
          <h3 style={heading}>Subscription</h3>
          {!tenantInfo ? (
            <div style={muted}>Loading...</div>
          ) : (
            <div style={{ display: 'grid', gap: '6px', fontSize: '13px' }}>
              <div><strong>{tenantInfo.name}</strong> <span style={muted}>(company code {tenantInfo.code})</span></div>
              <div>Status: <strong>{STATE_LABELS[access?.state] || access?.state}</strong>{access?.endsOn ? <span style={muted}> - until {access.endsOn}</span> : null}</div>
              {tenantInfo.plan && <div>Plan: <strong>{tenantInfo.plan.name}</strong></div>}
              {access?.message && <div style={muted}>{access.message}</div>}
              <div style={muted}>For questions about your plan, contact Mill Mate.</div>
            </div>
          )}
        </div>

        <form onSubmit={handleSave} style={card}>
          <h3 style={heading}>Purchase order details</h3>
          <div style={{ ...muted, marginBottom: '12px' }}>
            These addresses appear as Bill To / Ship To on POs. Ship To choices are the addresses in the same group as the Bill To.
            {usingBuiltIn && ' You are using the original built-in addresses; saving this form makes them editable.'}
          </div>

          {addresses.map((a, i) => (
            <div key={i} style={{ border: '1px dashed var(--border-color)', borderRadius: '10px', padding: '12px', marginBottom: '10px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <div className="form-group" style={{ flex: '1 1 150px', marginBottom: '8px' }}>
                  <label>Name</label>
                  <input className="form-control" value={a.name} onChange={e => updateAddress(i, 'name', e.target.value)} placeholder="e.g. Factory" required maxLength={80} />
                </div>
                <div className="form-group" style={{ flex: '1 1 150px', marginBottom: '8px' }}>
                  <label>Group</label>
                  <input className="form-control" value={a.group} onChange={e => updateAddress(i, 'group', e.target.value)} placeholder="e.g. Unit 1" maxLength={80} />
                </div>
              </div>
              <div className="form-group" style={{ marginBottom: '8px' }}>
                <label>Address lines (one per line)</label>
                <textarea className="form-control" rows={4} value={a.lines} onChange={e => updateAddress(i, 'lines', e.target.value)} required style={{ resize: 'vertical' }} />
              </div>
              <button type="button" className="btn-outline" onClick={() => setAddresses(prev => prev.filter((_, j) => j !== i))} style={{ width: 'auto', padding: '6px 12px', fontSize: '12px', color: 'var(--status-red)' }}>Remove</button>
            </div>
          ))}
          <button type="button" className="btn-outline" onClick={() => setAddresses(prev => [...prev, { name: '', group: '', lines: '' }])} style={{ width: 'auto', padding: '8px 14px', fontSize: '13px', marginBottom: '16px' }}>+ Add address</button>

          <div className="form-group">
            <label>Authorized signatory on POs</label>
            <input className="form-control" value={poSignatory} onChange={e => setPoSignatory(e.target.value)} placeholder="Name printed under Authorized Signatory" maxLength={80} />
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <div className="form-group" style={{ flex: '1 1 150px' }}>
              <label>GSTIN</label>
              <input className="form-control" value={gstin} onChange={e => setGstin(e.target.value.toUpperCase())} placeholder="15 characters" maxLength={15} />
            </div>
            <div className="form-group" style={{ flex: '1 1 150px' }}>
              <label>Office phone</label>
              <input className="form-control" value={phone} onChange={e => setPhone(e.target.value)} maxLength={20} />
            </div>
          </div>
          <div className="form-group">
            <label>Office email</label>
            <input className="form-control" type="email" value={email} onChange={e => setEmail(e.target.value)} maxLength={120} />
          </div>
          <div className="form-group">
            <label>9 AM WhatsApp summary</label>
            <div style={muted}>Sent to every Main Admin and Sub Admin at the phone number on their profile (with WhatsApp alerts on). Change a number in User Management.</div>
          </div>
          <button type="submit" className="btn-orange" disabled={saving} style={{ width: '100%', padding: '12px' }}>{saving ? 'Saving...' : 'Save company details'}</button>
        </form>

        {!tenantInfo?.isSupportSession && (
          <div style={card}>
            <h3 style={heading}>Mill Mate support access</h3>
            <div style={{ ...muted, marginBottom: '12px' }}>
              Allow Mill Mate support to open your app to help you. It switches off by itself, and every support visit is recorded.
            </div>
            {supportUntil && supportUntil > new Date() ? (
              <>
                <div style={{ fontSize: '13px', marginBottom: '10px' }}>Allowed until <strong>{supportUntil.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</strong>.</div>
                <button type="button" className="btn-outline" disabled={supportBusy} onClick={() => setSupport(0)} style={{ width: '100%', padding: '10px', color: 'var(--status-red)' }}>Stop support access now</button>
              </>
            ) : (
              <button type="button" className="btn-outline" disabled={supportBusy} onClick={() => setSupport(24)} style={{ width: '100%', padding: '10px' }}>Allow support for 24 hours</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
