import { format, formatDistanceToNow, differenceInDays, parseISO } from "date-fns";

export const formatDate = (dateStr: string | null | undefined): string => {
  if (!dateStr) return "—";
  try {
    return format(parseISO(dateStr), "dd MMM yyyy, HH:mm");
  } catch {
    return "—";
  }
};

export const formatDateShort = (dateStr: string | null | undefined): string => {
  if (!dateStr) return "—";
  try {
    return format(parseISO(dateStr), "dd MMM yyyy");
  } catch {
    return "—";
  }
};

export const timeAgo = (dateStr: string | null | undefined): string => {
  if (!dateStr) return "—";
  try {
    return formatDistanceToNow(parseISO(dateStr), { addSuffix: true });
  } catch {
    return "—";
  }
};

export const getDaysUntilExpiry = (expiryAt: string | null | undefined): number | null => {
  if (!expiryAt) return null;
  try {
    return differenceInDays(parseISO(expiryAt), new Date());
  } catch {
    return null;
  }
};

export const getExpiryDisplay = (expiryAt: string | null | undefined) => {
  const days = getDaysUntilExpiry(expiryAt);
  if (days === null) return { label: "No expiry", className: "text-zinc-500" };
  if (days < 0)  return { label: "Expired",              className: "text-red-400 font-semibold" };
  if (days === 0) return { label: "Expires today",        className: "text-red-400 font-semibold" };
  if (days <= 7)  return { label: `Expires in ${days}d`,  className: "text-red-400" };
  if (days <= 30) return { label: `Expires in ${days}d`,  className: "text-orange-400" };
  return { label: formatDateShort(expiryAt),              className: "text-zinc-400" };
};