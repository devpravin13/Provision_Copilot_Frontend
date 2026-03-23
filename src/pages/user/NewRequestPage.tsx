/**
 * NewRequestPage
 *
 * ─ No hardcoded dropdown data. All config (BU, environments, subnet types)
 *   comes from your API via props / context. Replace the TODO comments with
 *   your real API calls.
 *
 * ─ Project name is a free-text input (not a dropdown).
 *
 * ─ VNet name, subscription, resource group are derived / returned by API —
 *   shown as read-only once available.
 */

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

/* ─────────────────────────────────────────────
   CIDR VALIDATION  (pure logic, no hardcodes)
───────────────────────────────────────────── */
function ipToInt(ip: string) {
  return ip.split(".").reduce((a, o) => (a << 8) + parseInt(o, 10), 0) >>> 0;
}
function parseCidr(cidr: string) {
  const m = cidr.trim().match(/^(\d{1,3}\.){3}\d{1,3}\/(\d{1,2})$/);
  if (!m) return null;
  const [ip, prefix] = cidr.trim().split("/");
  const parts = ip.split(".").map(Number);
  if (parts.some((p) => p < 0 || p > 255)) return null;
  const px = parseInt(prefix, 10);
  if (px < 0 || px > 32) return null;
  return { ip: ipToInt(ip), prefix: px };
}
function netAddr(p: { ip: number; prefix: number }) {
  return ((p.prefix === 0 ? 0 : (~0 << (32 - p.prefix)) >>> 0) & p.ip) >>> 0;
}
function broadAddr(p: { ip: number; prefix: number }) {
  return (netAddr(p) + 2 ** (32 - p.prefix) - 1) >>> 0;
}
function cidrOverlap(a: string, b: string) {
  const pa = parseCidr(a), pb = parseCidr(b);
  if (!pa || !pb) return false;
  return netAddr(pa) <= broadAddr(pb) && netAddr(pb) <= broadAddr(pa);
}
function validateVnet(cidr: string): string {
  if (!cidr) return "";
  const p = parseCidr(cidr);
  if (!p) return "Invalid CIDR — expected format: 10.x.x.x/XX";
  if (((p.ip >>> 24) & 0xff) !== 10) return "VNet address must start with 10.";
  if (p.prefix >= 30) return `/${p.prefix} is too small — minimum /29`;
  if (p.prefix < 20)  return `/${p.prefix} is very large — please confirm`;
  return "";
}
function validateSubnet(cidr: string, vnets: string[], others: string[]): string {
  if (!cidr) return "";
  const p = parseCidr(cidr);
  if (!p) return "Invalid CIDR — expected format: 10.x.x.x/XX";
  if (((p.ip >>> 24) & 0xff) !== 10) return "Subnet must start with 10.";
  if (p.prefix >= 30) return `/${p.prefix} is too small — minimum /29`;
  if (vnets.length && !vnets.some((v) => {
    const pv = parseCidr(v); if (!pv) return false;
    const mask = (~0 << (32 - pv.prefix)) >>> 0;
    return ((netAddr(p) & mask) >>> 0) === netAddr(pv) && p.prefix > pv.prefix;
  })) return "Subnet must be contained within a VNet address block";
  if (others.includes(cidr.trim())) return "This address is already in use";
  if (others.some((o) => cidrOverlap(o, cidr))) return "Overlaps with an existing subnet";
  return "";
}

/* ─────────────────────────────────────────────
   TYPES
───────────────────────────────────────────── */
interface VnetBlock  { id: string; address: string; }
interface SubnetRow  { id: string; address: string; type: string; }
const uid = () => Math.random().toString(36).slice(2, 8);

/* ─────────────────────────────────────────────
   STYLES
───────────────────────────────────────────── */
const S = {
  input: {
    height: 40, width: "100%",
    background: "var(--white)",
    border: "1px solid var(--line)",
    borderRadius: "var(--r)",
    padding: "0 13px",
    fontSize: 14,
    color: "var(--text)",
    outline: "none",
    fontFamily: "var(--sans)",
    transition: "border-color .15s, box-shadow .15s",
  } as React.CSSProperties,
  readonly: {
    height: 40, width: "100%",
    background: "var(--bg)",
    border: "1px solid var(--line2)",
    borderRadius: "var(--r)",
    padding: "0 13px",
    fontSize: 14,
    color: "var(--muted)",
    fontFamily: "var(--sans)",
    display: "flex",
    alignItems: "center",
  } as React.CSSProperties,
  select: {
    height: 40, width: "100%",
    background: "var(--white)",
    border: "1px solid var(--line)",
    borderRadius: "var(--r)",
    padding: "0 32px 0 13px",
    fontSize: 14,
    color: "var(--text)",
    outline: "none",
    appearance: "none" as const,
    cursor: "pointer",
    fontFamily: "var(--sans)",
    transition: "border-color .15s, box-shadow .15s",
  } as React.CSSProperties,
};
const onFo = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
  e.target.style.borderColor = "var(--orange)";
  e.target.style.boxShadow   = "0 0 0 3px rgba(255,121,0,0.1)";
};
const onBl = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
  e.target.style.borderColor = "var(--line)";
  e.target.style.boxShadow   = "none";
};

/* ─── Field wrapper ─── */
function Field({ label, required, hint, error, children }: {
  label: string; required?: boolean; hint?: string; error?: string; children: React.ReactNode;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <label style={{ fontSize: 13, fontWeight: 500, color: "var(--text)" }}>
        {label}{required && <span style={{ color: "var(--orange)", marginLeft: 2 }}>*</span>}
      </label>
      {children}
      {hint  && !error && <span style={{ fontSize: 12, color: "var(--hint)" }}>{hint}</span>}
      {error && <span style={{ fontSize: 12, color: "var(--red)", display: "flex", alignItems: "center", gap: 4 }}>⚠ {error}</span>}
    </div>
  );
}

/* ─── Select with chevron ─── */
function Sel({ value, onChange, placeholder, options, disabled }: {
  value: string; onChange: (v: string) => void; placeholder?: string;
  options: Array<{ value: string; label: string }>; disabled?: boolean;
}) {
  return (
    <div style={{ position: "relative" }}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        style={{ ...S.select, background: disabled ? "var(--bg)" : "var(--white)", color: (disabled || !value) ? "var(--hint)" : "var(--text)" }}
        onFocus={onFo} onBlur={onBl}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <span style={{ position: "absolute", right: 11, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "var(--hint)", fontSize: 11 }}>▾</span>
    </div>
  );
}

/* ─── Section divider ─── */
function Sec({ label }: { label: string }) {
  return (
    <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 10, paddingTop: 4 }}>
      <span style={{ fontSize: 12, fontWeight: 600, color: "var(--orange)", whiteSpace: "nowrap" }}>{label}</span>
      <span style={{ flex: 1, height: 1, background: "var(--orange-mid)" }} />
    </div>
  );
}

/* ─── Info tile ─── */
function Tile({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div style={{ background: "var(--bg)", border: "1px solid var(--line2)", borderRadius: "var(--r)", padding: "10px 14px" }}>
      <div style={{ fontSize: 10, fontWeight: 600, color: "var(--hint)", marginBottom: 4, textTransform: "uppercase", letterSpacing: ".06em" }}>{label}</div>
      <div style={{ fontSize: 13, color: "var(--text)", fontFamily: mono ? "var(--mono)" : "var(--sans)", fontWeight: 500, wordBreak: "break-all" }}>{value || "—"}</div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   STEP INDICATOR  (compact)
───────────────────────────────────────────── */
function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", marginBottom: 16 }}>
      {steps.map((s, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", flex: i < steps.length - 1 ? 1 : "none" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
            
            {/* Smaller Circle */}
            <div
              style={{
                width: 20,
                height: 20,
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 10,
                fontWeight: 600,
                background:
                  i < current
                    ? "var(--green)"
                    : i === current
                    ? "var(--orange)"
                    : "var(--white)",
                color: i <= current ? "#fff" : "var(--hint)",
                border: i > current ? "1px solid var(--line)" : "none",
                transition: "all .2s",
              }}
            >
              {i < current ? "✓" : i + 1}
            </div>

            {/* Smaller Label */}
            <span
              style={{
                fontSize: 10,
                fontWeight: i === current ? 600 : 400,
                color:
                  i === current
                    ? "var(--orange)"
                    : i < current
                    ? "var(--green)"
                    : "var(--hint)",
              }}
            >
              {s}
            </span>
          </div>

          {/* Thinner connector */}
          {i < steps.length - 1 && (
            <div
              style={{
                flex: 1,
                height: 1,
                margin: "0 6px",
                marginBottom: 12,
                background: i < current ? "var(--green)" : "var(--line)",
              }}
            />
          )}
        </div>
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────
   MAIN PAGE
───────────────────────────────────────────── */
export default function NewRequestPage() {
  const navigate = useNavigate();

  const [step, setStep]     = useState(0);
  const [submitting, setSub] = useState(false);
  const [done, setDone]      = useState(false);

  /* ── Step 0 fields ── */
  const [projectName, setProjectName]   = useState("");   // free-text
  const [businessUnit, setBusinessUnit] = useState("");
  const [environment, setEnvironment]   = useState("");
  const [cloudProvider]                 = useState("azure");
  const [resourceType, setResourceType] = useState("vnet");

  /* Derived/API values — set by API response in real impl */
  const [location, setLocation]         = useState("");   // from API
  const [networkType, setNetworkType]   = useState("");   // from API
  const [subscription, setSubscription] = useState("");   // from API
  const [resourceGroup, setResourceGroup] = useState(""); // from API
  const [vnetName, setVnetName]         = useState("");   // from API

  /* ── Step 1 fields ── */
  const [blocks, setBlocks]   = useState<VnetBlock[]>([{ id: uid(), address: "" }]);
  const [subnets, setSubnets] = useState<SubnetRow[]>([
    { id: uid(), address: "", type: "" },
    { id: uid(), address: "", type: "" },
  ]);

  /* ── API option lists (populated from your real API) ── */
  const [busOptions]         = useState<Array<{ value: string; label: string }>>([]);    // TODO: fetch from API
  const [envOptions]         = useState<Array<{ value: string; label: string }>>([]);    // TODO: fetch from API
  const [subnetTypeOptions]  = useState<Array<{ value: string; label: string }>>([]);    // TODO: fetch from API

  /* ── Validation ── */
  const [s0Err, setS0Err] = useState<Record<string, string>>({});
  const [s1Err, setS1Err] = useState<Record<string, string>>({});

  const validateS0 = () => {
    const e: Record<string, string> = {};
    if (!projectName.trim()) e.project = "Project name is required";
    if (!businessUnit)       e.bu      = "Business unit is required";
    if (!environment)        e.env     = "Environment is required";
    setS0Err(e);
    return !Object.keys(e).length;
  };

  const validateS1 = () => {
    const e: Record<string, string> = {};
    const filled = blocks.filter((b) => b.address.trim());
    if (!filled.length) { e.noVnet = "At least one VNet address is required"; }
    blocks.forEach((b, i) => {
      if (!b.address) return;
      const err = validateVnet(b.address);
      if (err) e[`v${i}`] = err;
    });
    subnets.forEach((s, i) => {
      if (!s.address) return;
      const vnetAddrs = blocks.filter((b) => b.address).map((b) => b.address);
      const others    = subnets.filter((x, j) => j !== i && x.address).map((x) => x.address);
      const err = validateSubnet(s.address, vnetAddrs, others);
      if (err) e[`s${i}`] = err;
    });
    setS1Err(e);
    return !Object.keys(e).length;
  };

  /**
   * When BU + Env are selected, call your API to get:
   *   - location, networkType, subscription, resourceGroup, vnetName
   * Replace the TODO below with a real fetch.
   */
  const handleBuEnvChange = (newBu: string, newEnv: string) => {
    setBusinessUnit(newBu);
    setEnvironment(newEnv);
    if (newBu && newEnv) {
      // TODO: fetch location, networkType, subscription, rg, vnetName from API
      // e.g. api.getVnetConfig({ businessUnit: newBu, environment: newEnv })
      //   .then(r => { setLocation(r.location); setNetworkType(r.networkType); ... })
      setLocation("");
      setNetworkType("");
      setSubscription("");
      setResourceGroup("");
      setVnetName("");
    }
  };

  const next = () => {
    if (step === 0 && !validateS0()) return;
    if (step === 1 && !validateS1()) return;
    setStep((s) => s + 1);
  };

  const submit = () => {
    setSub(true);
    /**
     * TODO: replace setTimeout with your real API call, e.g.:
     *   api.createVnetRequest({ projectName, businessUnit, environment,
     *     vnetName, vnetAddresses, subnets, subscription, resourceGroup })
     *     .then(() => setDone(true))
     *     .catch(err => toast.error(err.message))
     *     .finally(() => setSub(false))
     */
    setTimeout(() => {
      toast.success("Request submitted — pending admin approval.");
      setSub(false);
      setDone(true);
    }, 700);
  };

  const STEPS = ["Project details", "VNet configuration", "Review & submit"];

  /* ── Success screen ── */
  if (done) return (
    <div className="page-enter" style={{ maxWidth: 520, margin: "0 auto" }}>
      <div style={{ background: "var(--white)", border: "1px solid var(--line)", borderRadius: "var(--r3)", padding: "48px 40px", textAlign: "center", boxShadow: "var(--shadow-md)" }}>
        <div style={{ width: 58, height: 58, borderRadius: "50%", background: "var(--green-bg)", border: "1px solid var(--green-border)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px", fontSize: 24 }}>✓</div>
        <h2 style={{ fontSize: 21, fontWeight: 600, color: "var(--black)", marginBottom: 9 }}>Request submitted!</h2>
        <p style={{ fontSize: 14, color: "var(--muted)", lineHeight: 1.7, marginBottom: 28 }}>
          Your VNet provisioning request for project <strong style={{ color: "var(--text)" }}>{projectName}</strong> has been submitted and is awaiting admin approval.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
          <button onClick={() => navigate("/dashboard")}
            style={{ fontSize: 14, fontWeight: 500, padding: "9px 20px", borderRadius: "var(--r)", border: "1px solid var(--line)", background: "var(--white)", color: "var(--muted)", cursor: "pointer", fontFamily: "var(--sans)" }}>
            Dashboard
          </button>
          <button onClick={() => { setDone(false); setStep(0); setProjectName(""); setBusinessUnit(""); setEnvironment(""); setLocation(""); setNetworkType(""); setSubscription(""); setResourceGroup(""); setVnetName(""); setBlocks([{ id: uid(), address: "" }]); setSubnets([{ id: uid(), address: "", type: "" }, { id: uid(), address: "", type: "" }]); setS0Err({}); setS1Err({}); }}
            style={{ fontSize: 14, fontWeight: 600, padding: "9px 20px", borderRadius: "var(--r)", background: "var(--orange)", color: "#fff", border: "none", cursor: "pointer", fontFamily: "var(--sans)", boxShadow: "0 2px 8px rgba(255,121,0,0.22)" }}>
            New request
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="page-enter" style={{ maxWidth: 700 }}>
      {/* Page header */}
      <div style={{ marginBottom: 14 }}>
        <h1 style={{ fontSize: 22, fontWeight: 600, color: "var(--black)", letterSpacing: "-.02em", marginBottom: 4 }}>
          New resource request
        </h1>
        <p style={{ fontSize: 14, color: "var(--muted)" }}>
          Provision a new Azure network resource for your project
        </p>
      </div>

      {/* Step indicator */}
      <Steps steps={STEPS} current={step} />

      {/* Form card */}
      <div style={{ background: "var(--white)", border: "1px solid var(--line)", borderRadius: "var(--r3)", boxShadow: "var(--shadow)", overflow: "hidden" }}>

        {/* ══ STEP 0 — Project details ══ */}
        {step === 0 && (
          <div style={{ padding: 20, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <Sec label="Project details" />

            {/* Project name — free text input */}
            <div style={{ gridColumn: "1 / -1" }}>
              <Field label="Project name" required error={s0Err.project}
                hint="Enter the name of the project this VNet is being provisioned for">
                <input
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g. ERP Platform, HR Portal, Analytics Hub…"
                  style={S.input}
                  onFocus={onFo} onBlur={onBl}
                />
              </Field>
            </div>

            {/* Business unit */}
            <Field label="Business unit" required error={s0Err.bu}>
              <Sel
                value={businessUnit}
                onChange={(v) => handleBuEnvChange(v, environment)}
                placeholder="Select business unit"
                options={busOptions}
              />
              {busOptions.length === 0 && (
                <span style={{ fontSize: 11, color: "var(--hint)", marginTop: 2 }}>
                  Loading business units from API…
                </span>
              )}
            </Field>

            {/* Environment */}
            <Field label="Environment" required error={s0Err.env}>
              <Sel
                value={environment}
                onChange={(v) => handleBuEnvChange(businessUnit, v)}
                placeholder="Select environment"
                options={envOptions}
                disabled={!businessUnit}
              />
              {!businessUnit && (
                <span style={{ fontSize: 11, color: "var(--hint)", marginTop: 2 }}>Select a business unit first</span>
              )}
            </Field>

            {/* Region — read-only, from API */}
            <Field label="Region" hint="Auto-determined from business unit + environment">
              <div style={S.readonly}>{location || <span style={{ color: "var(--hint)" }}>Select BU + environment to populate</span>}</div>
            </Field>

            {/* Cloud provider — locked */}
            <Field label="Cloud provider">
              <div style={S.readonly}>Microsoft Azure</div>
            </Field>

            <Sec label="Resource configuration" />

            {/* Resource type */}
            <div style={{ gridColumn: "1 / -1" }}>
              <Field label="Resource type" required>
                <Sel
                  value={resourceType}
                  onChange={setResourceType}
                  options={[
                    { value: "vnet", label: "Virtual Network (VNet)" },
                    { value: "vm",   label: "Virtual Machine — coming soon" },
                  ]}
                />
              </Field>
            </div>
          </div>
        )}

        {/* ══ STEP 1 — VNet configuration ══ */}
        {step === 1 && (
          <div style={{ padding: 28, display: "flex", flexDirection: "column", gap: 22 }}>

            {/* Generated VNet name banner */}
            {vnetName && (
              <div style={{ background: "var(--orange-light)", border: "1px solid var(--orange-mid)", borderRadius: "var(--r)", padding: "10px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <span style={{ fontSize: 13, color: "var(--orange-dark)", fontWeight: 500 }}>Generated VNet name</span>
                <span style={{ fontSize: 13, fontFamily: "var(--mono)", fontWeight: 600, color: "var(--orange-dark)" }}>{vnetName}</span>
              </div>
            )}

            {/* Meta tiles */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <Tile label="Network type"  value={networkType}  />
              <Tile label="Subscription"  value={subscription} mono />
              <Tile label="Resource group" value={resourceGroup} mono />
              <Tile label="Location"      value={location}     />
            </div>

            {/* VNet address spaces */}
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <label style={{ fontSize: 13, fontWeight: 500, color: "var(--text)" }}>
                  VNet address spaces <span style={{ color: "var(--orange)" }}>*</span>
                </label>
                <button type="button" onClick={() => setBlocks((b) => [...b, { id: uid(), address: "" }])}
                  style={{ fontSize: 12, fontWeight: 500, padding: "4px 12px", borderRadius: "var(--r)", border: "1px solid var(--orange-mid)", background: "var(--orange-light)", color: "var(--orange-dark)", cursor: "pointer", fontFamily: "var(--sans)" }}>
                  + Add block
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {blocks.map((block, i) => {
                  const err = s1Err[`v${i}`];
                  const ok  = block.address && !err;
                  return (
                    <div key={block.id}>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <span style={{ fontSize: 12, color: "var(--hint)", width: 20, textAlign: "right", flexShrink: 0 }}>{i + 1}.</span>
                        <input
                          value={block.address}
                          onChange={(e) => setBlocks((b) => b.map((x) => x.id === block.id ? { ...x, address: e.target.value } : x))}
                          placeholder="e.g. 10.40.0.0/22"
                          style={{ ...S.input, flex: 1, borderColor: err ? "var(--red)" : ok ? "var(--green)" : "var(--line)" }}
                          onFocus={onFo} onBlur={onBl}
                        />
                        {blocks.length > 1 && (
                          <button onClick={() => setBlocks((b) => b.filter((x) => x.id !== block.id))}
                            style={{ width: 30, height: 30, borderRadius: "var(--r)", border: "1px solid var(--line)", background: "transparent", cursor: "pointer", color: "var(--muted)", fontSize: 14, flexShrink: 0 }}>✕</button>
                        )}
                      </div>
                      {err && <p style={{ fontSize: 12, color: "var(--red)", marginTop: 4, paddingLeft: 28 }}>⚠ {err}</p>}
                      {ok  && <p style={{ fontSize: 12, color: "var(--green)", marginTop: 4, paddingLeft: 28 }}>✓ Valid CIDR</p>}
                    </div>
                  );
                })}
                {s1Err.noVnet && <p style={{ fontSize: 12, color: "var(--red)" }}>⚠ {s1Err.noVnet}</p>}
              </div>
              <p style={{ fontSize: 12, color: "var(--hint)", marginTop: 6 }}>
                Use /22 blocks starting with 10. (e.g. 10.40.0.0/22)
              </p>
            </div>

            {/* Subnets */}
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <label style={{ fontSize: 13, fontWeight: 500, color: "var(--text)" }}>Subnets</label>
                <button type="button" onClick={() => setSubnets((s) => [...s, { id: uid(), address: "", type: "" }])}
                  style={{ fontSize: 12, fontWeight: 500, padding: "4px 12px", borderRadius: "var(--r)", border: "1px solid var(--orange-mid)", background: "var(--orange-light)", color: "var(--orange-dark)", cursor: "pointer", fontFamily: "var(--sans)" }}>
                  + Add subnet
                </button>
              </div>

              <div style={{ border: "1px solid var(--line)", borderRadius: "var(--r2)", overflow: "hidden" }}>
                {/* Head */}
                <div style={{ display: "grid", gridTemplateColumns: "2fr 2.5fr 1.5fr 36px", padding: "8px 14px", background: "var(--bg)", borderBottom: "1px solid var(--line)" }}>
                  {["Address", "Generated subnet name", "Type", ""].map((h) => (
                    <span key={h} style={{ fontSize: 11, fontWeight: 600, color: "var(--hint)", textTransform: "uppercase", letterSpacing: ".05em" }}>{h}</span>
                  ))}
                </div>

                {subnets.map((s, i) => {
                  const err = s1Err[`s${i}`];
                  const ok  = s.address && !err;
                  return (
                    <div key={s.id} style={{ borderBottom: i < subnets.length - 1 ? "1px solid var(--line2)" : "none" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "2fr 2.5fr 1.5fr 36px", padding: "10px 14px", alignItems: "center", gap: 8 }}>
                        {/* Address */}
                        <input
                          value={s.address}
                          onChange={(e) => setSubnets((ss) => ss.map((x) => x.id === s.id ? { ...x, address: e.target.value } : x))}
                          placeholder="10.40.0.0/24"
                          style={{ height: 36, background: "var(--white)", border: `1px solid ${err ? "var(--red)" : ok ? "var(--green)" : "var(--line)"}`, borderRadius: "var(--r)", padding: "0 10px", fontSize: 13, color: "var(--text)", outline: "none", fontFamily: "var(--mono)", width: "100%", transition: "border-color .15s" }}
                          onFocus={onFo} onBlur={onBl}
                        />
                        {/* Auto name preview */}
                        <div style={{ height: 36, background: "var(--bg)", border: "1px solid var(--line2)", borderRadius: "var(--r)", padding: "0 10px", display: "flex", alignItems: "center", overflow: "hidden" }}>
                          {vnetName && s.type
                            ? <span style={{ fontSize: 12, fontFamily: "var(--mono)", color: "var(--muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {vnetName}-sub{String(i + 1).padStart(5, "0")}-{s.type}
                              </span>
                            : <span style={{ fontSize: 12, color: "var(--hint)" }}>auto-generated</span>
                          }
                        </div>
                        {/* Type */}
                        <div style={{ position: "relative" }}>
                          <select
                            value={s.type}
                            onChange={(e) => setSubnets((ss) => ss.map((x) => x.id === s.id ? { ...x, type: e.target.value } : x))}
                            style={{ ...S.select, height: 36, fontSize: 13, padding: "0 28px 0 10px", color: s.type ? "var(--text)" : "var(--hint)" }}
                            onFocus={onFo} onBlur={onBl}
                          >
                            <option value="">Select type</option>
                            {subnetTypeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                          </select>
                          <span style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "var(--hint)", fontSize: 10 }}>▾</span>
                        </div>
                        {/* Remove */}
                        <button
                          type="button"
                          onClick={() => { if (subnets.length > 1) setSubnets((ss) => ss.filter((x) => x.id !== s.id)); }}
                          disabled={subnets.length <= 1}
                          style={{ width: 28, height: 28, border: "1px solid var(--line)", borderRadius: "var(--r)", background: "transparent", cursor: subnets.length > 1 ? "pointer" : "not-allowed", color: "var(--muted)", fontSize: 13, opacity: subnets.length > 1 ? 1 : 0.3 }}>
                          ✕
                        </button>
                      </div>
                      {err && <div style={{ padding: "0 14px 8px", fontSize: 12, color: "var(--red)" }}>⚠ {err}</div>}
                      {ok  && <div style={{ padding: "0 14px 8px", fontSize: 12, color: "var(--green)" }}>✓ Valid subnet</div>}
                    </div>
                  );
                })}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
                <span style={{ fontSize: 12, color: "var(--hint)" }}>Leave address blank to skip. Max 2 subnets per type.</span>
                <span style={{ fontSize: 12, color: "var(--hint)" }}>{subnets.length} defined</span>
              </div>
            </div>

            {/* Error summary */}
            {Object.keys(s1Err).length > 0 && (
              <div style={{ background: "var(--red-bg)", border: "1px solid var(--red-border)", borderRadius: "var(--r)", padding: "12px 16px" }}>
                <p style={{ fontSize: 13, fontWeight: 600, color: "var(--red)", marginBottom: 4 }}>Issues to resolve before continuing:</p>
                {Object.values(s1Err).map((e, i) => <p key={i} style={{ fontSize: 12, color: "var(--red)", marginTop: 2 }}>• {e}</p>)}
              </div>
            )}
          </div>
        )}

        {/* ══ STEP 2 — Review ══ */}
        {step === 2 && (
          <div style={{ padding: 28 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--orange)" }}>Review your request</span>
              <span style={{ flex: 1, height: 1, background: "var(--orange-mid)" }} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 16 }}>
              <Tile label="Project name"   value={projectName} />
              <Tile label="Business unit"  value={businessUnit} />
              <Tile label="Environment"    value={environment} />
              <Tile label="Location"       value={location} />
              <Tile label="Network type"   value={networkType} />
              <Tile label="Cloud provider" value="Microsoft Azure" />
              <Tile label="VNet name"      value={vnetName}     mono />
              <Tile label="Address space"  value={blocks.filter((b) => b.address).map((b) => b.address).join(", ")} mono />
              <Tile label="Subscription"   value={subscription} mono />
              <Tile label="Resource group" value={resourceGroup} mono />
            </div>

            {/* Subnets summary */}
            {subnets.filter((s) => s.address).length > 0 && (
              <>
                <p style={{ fontSize: 11, fontWeight: 600, color: "var(--hint)", marginBottom: 8, textTransform: "uppercase", letterSpacing: ".06em" }}>
                  Subnets ({subnets.filter((s) => s.address).length})
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 18 }}>
                  {subnets.filter((s) => s.address).map((s, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 13px", background: "var(--bg)", border: "1px solid var(--line)", borderRadius: "var(--r)" }}>
                      <span style={{ fontSize: 13, fontFamily: "var(--mono)", color: "var(--muted)", flex: 1 }}>{s.address}</span>
                      {s.type && <span style={{ fontSize: 12, padding: "2px 8px", borderRadius: 4, background: "var(--orange-light)", color: "var(--orange-dark)", border: "1px solid var(--orange-mid)", fontWeight: 500 }}>{s.type}</span>}
                    </div>
                  ))}
                </div>
              </>
            )}

            <div style={{ background: "var(--amber-bg)", border: "1px solid var(--amber-border)", borderRadius: "var(--r)", padding: "11px 15px", fontSize: 13, color: "var(--amber)", lineHeight: 1.6 }}>
              ⚠ Submitting will create a pending request. Provisioning begins only after admin approval.
            </div>
          </div>
        )}

        {/* ── Form footer ── */}
        <div style={{ padding: "16px 28px", borderTop: "1px solid var(--line2)", display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--bg)" }}>
          <button
            type="button"
            onClick={() => step === 0 ? navigate("/dashboard") : setStep((s) => s - 1)}
            style={{ fontSize: 14, fontWeight: 500, padding: "9px 20px", borderRadius: "var(--r)", border: "1px solid var(--line)", background: "var(--white)", color: "var(--muted)", cursor: "pointer", fontFamily: "var(--sans)", transition: "all .15s" }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--hint)"; e.currentTarget.style.color = "var(--text)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--line)"; e.currentTarget.style.color = "var(--muted)"; }}
          >
            {step === 0 ? "Cancel" : "← Back"}
          </button>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 13, color: "var(--hint)" }}>Step {step + 1} of {STEPS.length}</span>
            {step < STEPS.length - 1 ? (
              <button type="button" onClick={next}
                style={{ fontSize: 14, fontWeight: 600, padding: "9px 22px", borderRadius: "var(--r)", background: "var(--orange)", color: "#fff", border: "none", cursor: "pointer", fontFamily: "var(--sans)", boxShadow: "0 2px 8px rgba(255,121,0,0.22)", transition: "opacity .15s" }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.88")}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}>
                Continue →
              </button>
            ) : (
              <button type="button" onClick={submit} disabled={submitting}
                style={{ fontSize: 14, fontWeight: 600, padding: "9px 22px", borderRadius: "var(--r)", background: "var(--orange)", color: "#fff", border: "none", cursor: submitting ? "not-allowed" : "pointer", fontFamily: "var(--sans)", display: "flex", alignItems: "center", gap: 8, opacity: submitting ? 0.7 : 1, boxShadow: "0 2px 8px rgba(255,121,0,0.22)", transition: "opacity .15s" }}
                onMouseEnter={(e) => { if (!submitting) e.currentTarget.style.opacity = "0.88"; }}
                onMouseLeave={(e) => { e.currentTarget.style.opacity = submitting ? "0.7" : "1"; }}>
                {submitting && <span style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,.3)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin .7s linear infinite", display: "inline-block", flexShrink: 0 }} />}
                {submitting ? "Submitting…" : "Submit request →"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
