import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { getConfig, getSubscriptions } from "../../api/config";
import { getProjects, createProject, type Project } from "../../api/projects";
import {
  suggestAddresses,
  suggestSubnets,
  getNextVnetName,
  checkVnetExists,
  createVnet,
  type SubnetInput,
} from "../../api/vnet";
import {
  BU_ENV_LOCATION_MAP,
  LOCATION_NETWORK_TYPES,
  DEFAULT_SUBNET_SHORT_NAMES,
} from "../../utils/constants";

// ─── CIDR Validation (inline — from your cidr.ts) ────────────────────────────
function ipToInt(ip: string): number {
  return ip.split(".").reduce((acc, o) => (acc << 8) + parseInt(o, 10), 0) >>> 0;
}
function parseCidr(cidr: string): { ip: number; prefix: number } | null {
  const match = cidr.trim().match(/^(\d{1,3}\.){3}\d{1,3}\/(\d{1,2})$/);
  if (!match) return null;
  const [ipPart, prefixPart] = cidr.trim().split("/");
  const parts = ipPart.split(".").map(Number);
  if (parts.some((p) => p < 0 || p > 255)) return null;
  const prefix = parseInt(prefixPart, 10);
  if (prefix < 0 || prefix > 32) return null;
  return { ip: ipToInt(ipPart), prefix };
}
function networkAddress(p: { ip: number; prefix: number }): number {
  const mask = p.prefix === 0 ? 0 : (~0 << (32 - p.prefix)) >>> 0;
  return (p.ip & mask) >>> 0;
}
function broadcastAddress(p: { ip: number; prefix: number }): number {
  const mask = p.prefix === 0 ? 0 : (~0 << (32 - p.prefix)) >>> 0;
  const net = p.ip & mask;
  return (net + (2 ** (32 - p.prefix) - 1)) >>> 0;
}
function cidrOverlap(a: string, b: string): boolean {
  const pa = parseCidr(a); const pb = parseCidr(b);
  if (!pa || !pb) return false;
  return networkAddress(pa) <= broadcastAddress(pb) && networkAddress(pb) <= broadcastAddress(pa);
}

type CidrSeverity = "error" | "warning" | "";
interface CidrResult { message: string; severity: CidrSeverity; }

function validateVnetCidr(cidr: string): CidrResult {
  const p = parseCidr(cidr);
  if (!p) return { message: "Invalid CIDR format. Expected: 10.x.x.x/XX", severity: "error" };
  const first = (p.ip >>> 24) & 0xff;
  if (first !== 10) return { message: "VNet address must start with 10.", severity: "error" };
  if (p.prefix >= 30) return { message: `/${p.prefix} is too small. Minimum is /29.`, severity: "error" };
  if (p.prefix < 20) return { message: `/${p.prefix} is a very large VNet. Please confirm.`, severity: "warning" };
  return { message: "", severity: "" };
}

function validateSubnetCidr(subnet: string, vnets: string[], others: string[]): CidrResult {
  const p = parseCidr(subnet);
  if (!p) return { message: "Invalid CIDR format. Expected: 10.x.x.x/XX", severity: "error" };
  const first = (p.ip >>> 24) & 0xff;
  if (first !== 10) return { message: "Subnet must start with 10.", severity: "error" };
  if (p.prefix >= 30) return { message: `/${p.prefix} is too small. Minimum /29.`, severity: "error" };
  if (p.prefix < 20) return { message: `/${p.prefix} is very large. Please confirm.`, severity: "warning" };
  if (vnets.length === 0) return { message: "Add a VNet address block first.", severity: "error" };
  const fits = vnets.some((v) => {
    const pv = parseCidr(v);
    if (!pv) return false;
    const mask = (~0 << (32 - pv.prefix)) >>> 0;
    return ((networkAddress(p) & mask) >>> 0) === networkAddress(pv) && p.prefix > pv.prefix;
  });
  if (!fits) return { message: "Subnet must be contained within a VNet address block.", severity: "error" };
  if (others.map((c) => c.trim()).includes(subnet.trim()))
    return { message: "This subnet address is already used.", severity: "error" };
  if (others.some((o) => cidrOverlap(o, subnet)))
    return { message: "This subnet overlaps with an existing subnet.", severity: "error" };
  return { message: "", severity: "" };
}

// ─── Types ────────────────────────────────────────────────────────────────────
interface SubnetRow {
  id:              string;
  subnetAddress:   string;
  subnetType:      string;
  subnetShortName: string;
}

interface VnetBlock {
  id:      string;
  address: string;
}

const genId = () => Math.random().toString(36).slice(2, 9);

// ─── Shared styles ────────────────────────────────────────────────────────────
const selectCls =
  "w-full bg-[#0d0d0d] border border-[#2a2a2a] rounded-lg px-3 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-[#ff7900] transition-colors appearance-none cursor-pointer";

const inputCls =
  "w-full bg-[#0d0d0d] border border-[#2a2a2a] rounded-lg px-3 py-2.5 text-sm text-white font-mono placeholder:text-zinc-700 focus:outline-none focus:border-[#ff7900] transition-colors";

const inputErrCls =
  "w-full bg-[#0d0d0d] border border-red-500/60 rounded-lg px-3 py-2.5 text-sm text-white font-mono placeholder:text-zinc-700 focus:outline-none focus:border-red-500 transition-colors";

const inputWarnCls =
  "w-full bg-[#0d0d0d] border border-yellow-500/60 rounded-lg px-3 py-2.5 text-sm text-white font-mono placeholder:text-zinc-700 focus:outline-none focus:border-yellow-500 transition-colors";

const inputOkCls =
  "w-full bg-[#0d0d0d] border border-green-500/40 rounded-lg px-3 py-2.5 text-sm text-white font-mono placeholder:text-zinc-700 focus:outline-none focus:border-green-500 transition-colors";

const readonlyCls =
  "w-full bg-[#080808] border border-[#1a1a1a] rounded-lg px-3 py-2.5 text-sm text-zinc-500 font-mono cursor-not-allowed select-none";

const disabledSelectCls =
  "w-full bg-[#080808] border border-[#1a1a1a] rounded-lg px-3 py-2.5 text-sm text-zinc-600 font-mono cursor-not-allowed appearance-none";

function getCidrInputCls(val: string, result: CidrResult | null): string {
  if (!val) return inputCls;
  if (!result) return inputCls;
  if (result.severity === "error")   return inputErrCls;
  if (result.severity === "warning") return inputWarnCls;
  return inputOkCls;
}

// ─── Field wrapper ────────────────────────────────────────────────────────────
function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[11px] font-mono text-zinc-400 tracking-widest">{label}</label>
      {children}
      {hint && <p className="text-[10px] font-mono text-zinc-600">{hint}</p>}
    </div>
  );
}

function SelectWrapper({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      {children}
      <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 text-xs">▾</div>
    </div>
  );
}

// ─── Validation message ───────────────────────────────────────────────────────
function ValidationMsg({ result }: { result: CidrResult | null }) {
  if (!result || !result.message) return null;
  return (
    <p className={`text-[10px] font-mono mt-1 flex items-center gap-1 ${
      result.severity === "error" ? "text-red-400" : "text-yellow-400"
    }`}>
      <span>{result.severity === "error" ? "✕" : "⚠"}</span>
      {result.message}
    </p>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function NewRequestPage() {
  const navigate    = useNavigate();
  const queryClient = useQueryClient();

  // ── Form fields ──────────────────────────────────────────────────────────────
  const [selectedProjectId, setSelectedProjectId] = useState<number | "">("");
  const [businessUnit, setBusinessUnit]           = useState("");
  const [environment, setEnvironment]             = useState("");
  const [resourceType, setResourceType]           = useState("");

  // derived / read-only
  const [location, setLocation]       = useState("");
  const [networkType, setNetworkType] = useState("");

  // VNet accordion
  const [accordionOpen, setAccordionOpen] = useState(false);

  // VNet address blocks — default 1
  const [vnetBlocks, setVnetBlocks] = useState<VnetBlock[]>([
    { id: genId(), address: "" },
  ]);

  // Subnets — default 3
  const [subnets, setSubnets] = useState<SubnetRow[]>([
    { id: genId(), subnetAddress: "", subnetType: "appgw",    subnetShortName: "appgw1"    },
    { id: genId(), subnetAddress: "", subnetType: "internal",  subnetShortName: "internal1" },
    { id: genId(), subnetAddress: "", subnetType: "external",  subnetShortName: "external1" },
  ]);

  // VNet name
  const [vnetNamePreview, setVnetNamePreview]     = useState("");
  const [vnetNameChecking, setVnetNameChecking]   = useState(false);
  const [vnetNameError, setVnetNameError]         = useState("");
  const [vnetNameAvailable, setVnetNameAvailable] = useState(false);
  const vnetCheckTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // loading states
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [loadingSubnets, setLoadingSubnets]     = useState(false);
  const [loadingName, setLoadingName]           = useState(false);

  // inline project creation
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [newProjectName, setNewProjectName]       = useState("");
  const [creatingProject, setCreatingProject]     = useState(false);
  const createInputRef = useRef<HTMLInputElement>(null);

  // submit
  const [submitting, setSubmitting] = useState(false);

  // ── Queries ──────────────────────────────────────────────────────────────────
  const { data: projects = [], refetch: refetchProjects } = useQuery({
    queryKey: ["projects"],
    queryFn:  getProjects,
  });

  const { data: config } = useQuery({
    queryKey:  ["config"],
    queryFn:   getConfig,
    staleTime: Infinity,
  });

  const { data: subscriptions = [] } = useQuery({
    queryKey:  ["subscriptions"],
    queryFn:   getSubscriptions,
    staleTime: Infinity,
  });

  // ── Derived ──────────────────────────────────────────────────────────────────
  const matchedSubscription =
    subscriptions.find((s) =>
      s.subscriptionName.toLowerCase().includes(environment.toLowerCase())
    ) ?? null;

  const selectedProject: Project | undefined =
    projects.find((p) => p.projectId === Number(selectedProjectId));

  const customerName = selectedProject
    ? selectedProject.projectName.toLowerCase().replace(/[^a-z0-9]/g, "")
    : "";

  const vnetAddressStrings = vnetBlocks.map((b) => b.address).filter((a) => a.trim());

  // ── CIDR validations ─────────────────────────────────────────────────────────
  const vnetValidations: Record<string, CidrResult> = {};
  vnetBlocks.forEach((b) => {
    if (b.address.trim()) {
      vnetValidations[b.id] = validateVnetCidr(b.address.trim());
    }
  });

  const subnetValidations: Record<string, CidrResult> = {};
  subnets.forEach((s) => {
    if (s.subnetAddress.trim()) {
      const others = subnets
        .filter((x) => x.id !== s.id && x.subnetAddress.trim())
        .map((x) => x.subnetAddress.trim());
      subnetValidations[s.id] = validateSubnetCidr(
        s.subnetAddress.trim(),
        vnetAddressStrings,
        others
      );
    }
  });

  const hasVnetErrors   = Object.values(vnetValidations).some((v) => v.severity === "error");
  const hasSubnetErrors = Object.values(subnetValidations).some((v) => v.severity === "error");

  // ── Auto-fill location + networkType ─────────────────────────────────────────
  useEffect(() => {
    if (businessUnit && environment) {
      const loc      = BU_ENV_LOCATION_MAP[environment]?.[businessUnit] ?? "";
      const netTypes = LOCATION_NETWORK_TYPES[loc] ?? [];
      setLocation(loc);
      setNetworkType(netTypes[0] ?? "");
    } else {
      setLocation("");
      setNetworkType("");
      setVnetBlocks([{ id: genId(), address: "" }]);
      setSubnets([
        { id: genId(), subnetAddress: "", subnetType: "appgw",    subnetShortName: "appgw1"    },
        { id: genId(), subnetAddress: "", subnetType: "internal",  subnetShortName: "internal1" },
        { id: genId(), subnetAddress: "", subnetType: "external",  subnetShortName: "external1" },
      ]);
      setVnetNamePreview("");
    }
  }, [businessUnit, environment]);

  // ── Auto-fill VNet addresses ──────────────────────────────────────────────────
  useEffect(() => {
    if (!location || !networkType) return;
    setLoadingAddresses(true);
    suggestAddresses()
      .then((addrs) => {
        // Only set the first address by default (user can add more)
        setVnetBlocks([{ id: genId(), address: addrs[0] ?? "" }]);
      })
      .catch(() => {})
      .finally(() => setLoadingAddresses(false));
  }, [location, networkType]);

  // ── Auto-fill subnets from first VNet address ──────────────────────────────
  const firstAddress = vnetBlocks[0]?.address ?? "";
  useEffect(() => {
    if (!firstAddress || !firstAddress.includes("/")) return;
    setLoadingSubnets(true);
    suggestSubnets(firstAddress)
      .then((addrs) => {
        setSubnets((prev) =>
          prev.map((s, i) => ({ ...s, subnetAddress: addrs[i] ?? s.subnetAddress }))
        );
      })
      .catch(() => {})
      .finally(() => setLoadingSubnets(false));
  }, [firstAddress]);

  // ── VNet name preview ─────────────────────────────────────────────────────────
  const fetchNamePreview = useCallback(async () => {
    if (!customerName || !businessUnit || !environment || !location) {
      setVnetNamePreview("");
      return;
    }
    setLoadingName(true);
    try {
      const name = await getNextVnetName({ customer: customerName, businessUnit, environment, location });
      setVnetNamePreview(name);
      // Check availability
      if (name) {
        setVnetNameChecking(true);
        setVnetNameError("");
        setVnetNameAvailable(false);
        if (vnetCheckTimer.current) clearTimeout(vnetCheckTimer.current);
        vnetCheckTimer.current = setTimeout(async () => {
          try {
            const exists = await checkVnetExists(name);
            if (exists) {
              setVnetNameError("This VNet name already exists.");
              setVnetNameAvailable(false);
            } else {
              setVnetNameError("");
              setVnetNameAvailable(true);
            }
          } catch {
            setVnetNameError("");
          } finally {
            setVnetNameChecking(false);
          }
        }, 400);
      }
    } catch {
      setVnetNamePreview("");
    } finally {
      setLoadingName(false);
    }
  }, [customerName, businessUnit, environment, location]);

  useEffect(() => {
    const t = setTimeout(fetchNamePreview, 600);
    return () => clearTimeout(t);
  }, [fetchNamePreview]);

  // Focus create input
  useEffect(() => {
    if (showCreateProject) setTimeout(() => createInputRef.current?.focus(), 50);
  }, [showCreateProject]);

  // ── Project creation ──────────────────────────────────────────────────────────
  const handleCreateProject = async () => {
    if (!newProjectName.trim()) return;
    setCreatingProject(true);
    try {
      const proj = await createProject(newProjectName.trim());
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      await refetchProjects();
      setSelectedProjectId(proj.projectId);
      setShowCreateProject(false);
      setNewProjectName("");
      toast.success(`Project "${proj.projectName}" created and selected.`);
    } catch {
      toast.error("Failed to create project.");
    } finally {
      setCreatingProject(false);
    }
  };

  // ── VNet block operations ─────────────────────────────────────────────────────
  const addVnetBlock = () => {
    setVnetBlocks((prev) => [...prev, { id: genId(), address: "" }]);
  };

  const removeVnetBlock = (id: string) => {
    if (vnetBlocks.length <= 1) return;
    setVnetBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  const updateVnetBlock = (id: string, value: string) => {
    setVnetBlocks((prev) => prev.map((b) => b.id === id ? { ...b, address: value } : b));
  };

  // ── Subnet operations ─────────────────────────────────────────────────────────
  const addSubnet = () => {
    setSubnets((prev) => [...prev, { id: genId(), subnetAddress: "", subnetType: "appgw", subnetShortName: "appgw1" }]);
  };

  const removeSubnet = (id: string) => {
    if (subnets.length <= 1) return;
    setSubnets((prev) => prev.filter((s) => s.id !== id));
  };

  const updateSubnet = (id: string, field: keyof SubnetRow, value: string) => {
    setSubnets((prev) => {
      const next = prev.map((s) => {
        if (s.id !== id) return s;
        const updated = { ...s, [field]: value };
        if (field === "subnetType") {
          // Count existing subnets of same type (excluding self)
          const sameType = prev.filter((x) => x.id !== id && x.subnetType === value).length;
          updated.subnetShortName = `${value}${sameType + 1}`;
        }
        return updated;
      });
      return next;
    });
  };

  // ── Subnet type change with max-2 guard ───────────────────────────────────────
  const handleSubnetTypeChange = (id: string, type: string) => {
    const sameTypeCount = subnets.filter((s) => s.id !== id && s.subnetType === type).length;
    if (sameTypeCount >= 2) {
      toast.error("Maximum 2 subnets allowed per type.");
      return;
    }
    updateSubnet(id, "subnetType", type);
  };

  // ── Submit ────────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!selectedProjectId) { toast.error("Please select a project."); return; }
    if (!businessUnit)       { toast.error("Please select a business unit."); return; }
    if (!environment)        { toast.error("Please select an environment."); return; }
    if (!resourceType)       { toast.error("Please select a resource type."); return; }

    if (resourceType === "vnet") {
      if (!matchedSubscription) { toast.error("No matching subscription found."); return; }
      if (hasVnetErrors)   { toast.error("Fix VNet address errors before submitting."); return; }
      if (hasSubnetErrors) { toast.error("Fix subnet address errors before submitting."); return; }
      if (vnetNameError)   { toast.error("VNet name is not available."); return; }
      if (vnetNameChecking) { toast.error("Checking VNet name availability, please wait..."); return; }

      const filledAddresses = vnetBlocks.map((b) => b.address.trim()).filter(Boolean);
      if (filledAddresses.length === 0) { toast.error("At least one VNet address is required."); return; }

      const filledSubnets: SubnetInput[] = subnets
        .filter((s) => s.subnetAddress.trim())
        .map((s) => ({
          subnetAddress:   s.subnetAddress.trim(),
          subnetType:      s.subnetType,
          subnetShortName: s.subnetShortName.trim(),
        }));
      if (filledSubnets.length === 0) { toast.error("At least one subnet is required."); return; }

      setSubmitting(true);
      try {
        await createVnet({
          projectId:      Number(selectedProjectId),
          subscriptionId: matchedSubscription.subscriptionId,
          resourceGroup:  matchedSubscription.resourceGroup,
          customerName:   customerName || "default",
          businessUnit,
          networkType,
          location,
          environment,
          vnetAddresses:  filledAddresses,
          subnets:        filledSubnets,
        });
        toast.success("VNet request submitted successfully!");
        navigate("/dashboard");
      } catch (err: unknown) {
        const error = err as { response?: { data?: { message?: string } } };
        toast.error(error?.response?.data?.message ?? "Failed to submit request.");
      } finally {
        setSubmitting(false);
      }
    }
  };

  const resourceOptions = [
    { value: "vnet",   label: "Virtual Network (VNet)", available: true  },
    { value: "vm",     label: "Virtual Machine — Coming Soon",    available: false },
    { value: "webapp", label: "Web Application — Coming Soon",    available: false },
  ];

  const cloudOptions = [
    { value: "azure", label: "Microsoft Azure",                  available: true  },
    { value: "aws",   label: "Amazon Web Services — Coming Soon", available: false },
    { value: "gcp",   label: "Google Cloud Platform — Coming Soon", available: false },
  ];

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-white font-mono font-bold text-xl tracking-tight">NEW RESOURCE REQUEST</h1>
        <p className="text-zinc-500 text-xs font-mono mt-0.5">Provision a new Azure network resource</p>
      </div>

      <div className="bg-[#111] border border-[#1e1e1e] rounded-xl p-6 space-y-5">

        {/* ── Project Name ── */}
        <Field label="PROJECT NAME">
          <div className="space-y-2">
            <SelectWrapper>
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value === "" ? "" : Number(e.target.value))}
                className={selectCls}
              >
                <option value="">Select a project</option>
                {projects.map((p) => (
                  <option key={p.projectId} value={p.projectId}>{p.projectName}</option>
                ))}
              </select>
            </SelectWrapper>

            {!showCreateProject ? (
              <button type="button" onClick={() => setShowCreateProject(true)}
                className="text-[11px] font-mono text-[#ff7900] hover:text-[#e86e00] transition-colors">
                + Create new project
              </button>
            ) : (
              <div className="flex gap-2 items-center">
                <input
                  ref={createInputRef}
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="Project name"
                  className="flex-1 bg-[#0a0a0a] border border-[#ff7900]/30 rounded-lg px-3 py-2 text-sm text-white font-mono placeholder:text-zinc-700 focus:outline-none focus:border-[#ff7900] transition-colors"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleCreateProject();
                    if (e.key === "Escape") { setShowCreateProject(false); setNewProjectName(""); }
                  }}
                />
                <button type="button" onClick={handleCreateProject}
                  disabled={creatingProject || !newProjectName.trim()}
                  className="bg-[#ff7900] hover:bg-[#e86e00] disabled:opacity-50 text-black font-bold font-mono text-xs px-3 py-2 rounded-lg transition-all">
                  {creatingProject ? "..." : "CREATE"}
                </button>
                <button type="button" onClick={() => { setShowCreateProject(false); setNewProjectName(""); }}
                  className="text-zinc-500 hover:text-white font-mono text-xs px-3 py-2 border border-[#2a2a2a] rounded-lg transition-all">
                  ✕
                </button>
              </div>
            )}
          </div>
        </Field>

        {/* ── Business Code ── */}
        <Field label="BUSINESS CODE">
          <SelectWrapper>
            <select value={businessUnit} onChange={(e) => setBusinessUnit(e.target.value)} className={selectCls}>
              <option value="">Select business unit</option>
              {(config?.businessUnits ?? []).map((bu) => (
                <option key={bu.id} value={bu.name}>{bu.name.toUpperCase()}</option>
              ))}
            </select>
          </SelectWrapper>
        </Field>

        {/* ── Cloud Provider ── */}
        <Field label="CLOUD PROVIDER">
          <SelectWrapper>
            <select value="azure" disabled className={disabledSelectCls}>
              {cloudOptions.map((c) => (
                <option key={c.value} value={c.value} disabled={!c.available}>{c.label}</option>
              ))}
            </select>
          </SelectWrapper>
        </Field>

        {/* ── Region ── */}
        <Field label="REGION" hint="Auto-determined from business code + environment">
          <div className={readonlyCls}>{location || "—"}</div>
        </Field>

        {/* ── Environment ── */}
        <Field label="ENVIRONMENT">
          <SelectWrapper>
            <select value={environment} onChange={(e) => setEnvironment(e.target.value)} className={selectCls}>
              <option value="">Select environment</option>
              {(config?.environments ?? []).map((env) => (
                <option key={env.id} value={env.name}>{env.name.toUpperCase()}</option>
              ))}
            </select>
          </SelectWrapper>
        </Field>

        {/* ── List of Cloud Resources ── */}
        <Field label="LIST OF CLOUD RESOURCES">
          <SelectWrapper>
            <select
              value={resourceType}
              onChange={(e) => {
                const opt = resourceOptions.find((r) => r.value === e.target.value);
                if (opt && !opt.available) return;
                setResourceType(e.target.value);
              }}
              className={selectCls}
            >
              <option value="">Select resource type</option>
              {resourceOptions.map((r) => (
                <option key={r.value} value={r.value} disabled={!r.available}>{r.label}</option>
              ))}
            </select>
          </SelectWrapper>
        </Field>

        {/* ── VNet Accordion ── */}
        {resourceType === "vnet" && (
          <div className={`border rounded-xl overflow-hidden transition-colors ${
            hasVnetErrors || hasSubnetErrors || vnetNameError
              ? "border-red-500/40"
              : accordionOpen
              ? "border-[#ff7900]/30"
              : "border-[#2a2a2a]"
          }`}>

            {/* Accordion header */}
            <button
              type="button"
              onClick={() => setAccordionOpen(!accordionOpen)}
              className="w-full flex items-center justify-between px-4 py-3 bg-[#0d0d0d] hover:bg-[#131313] transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="text-[#ff7900] text-xs font-mono">{accordionOpen ? "▼" : "▶"}</span>
                <span className="text-white font-mono font-semibold text-sm">VNET</span>
                {vnetNamePreview && !loadingName && !vnetNameError && (
                  <span className="text-zinc-500 font-mono text-xs truncate max-w-[200px]">
                    — {vnetNamePreview}
                  </span>
                )}
                {loadingName && <span className="text-zinc-600 font-mono text-xs">— generating...</span>}
                {vnetNameChecking && <span className="text-zinc-600 font-mono text-xs">— checking...</span>}
              </div>
              <div className="flex items-center gap-2">
                {(hasVnetErrors || hasSubnetErrors || vnetNameError) && (
                  <span className="text-[10px] font-mono text-red-400 border border-red-500/20 px-2 py-0.5 rounded">
                    ⚠ Errors
                  </span>
                )}
                {vnetNameAvailable && !vnetNameError && vnetNamePreview && (
                  <span className="text-[10px] font-mono text-green-400 border border-green-500/20 px-2 py-0.5 rounded">
                    ✓ Name available
                  </span>
                )}
                {!accordionOpen && !location && (
                  <span className="text-[10px] font-mono text-zinc-700">Select BU + ENV first</span>
                )}
              </div>
            </button>

            {/* Accordion body */}
            {accordionOpen && (
              <div className="p-4 space-y-5 bg-[#0a0a0a] border-t border-[#1e1e1e]">

                {/* Network type + subscription */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-[#111] border border-[#1e1e1e] rounded-lg px-3 py-2">
                    <div className="text-[10px] font-mono text-zinc-600 mb-0.5 tracking-widest">NETWORK TYPE</div>
                    <div className="text-sm font-mono text-zinc-300">{networkType || "—"}</div>
                  </div>
                  <div className="bg-[#111] border border-[#1e1e1e] rounded-lg px-3 py-2 overflow-hidden">
                    <div className="text-[10px] font-mono text-zinc-600 mb-0.5 tracking-widest">SUBSCRIPTION</div>
                    <div className="text-xs font-mono text-zinc-300 truncate" title={matchedSubscription?.subscriptionName}>
                      {matchedSubscription?.subscriptionName ?? "—"}
                    </div>
                  </div>
                </div>

                {/* VNet name status */}
                {vnetNamePreview && (
                  <div className={`flex items-center justify-between rounded-lg px-3 py-2 border ${
                    vnetNameError
                      ? "bg-red-500/5 border-red-500/20"
                      : vnetNameAvailable
                      ? "bg-green-500/5 border-green-500/20"
                      : "bg-[#111] border-[#1e1e1e]"
                  }`}>
                    <span className="text-[10px] font-mono text-zinc-600 tracking-widest">GENERATED NAME</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-[#ff7900]">{vnetNamePreview}</span>
                      {vnetNameChecking && (
                        <span className="w-3 h-3 border border-zinc-600 border-t-[#ff7900] rounded-full animate-spin" />
                      )}
                      {vnetNameError && <span className="text-[10px] font-mono text-red-400">✕ Taken</span>}
                      {vnetNameAvailable && !vnetNameError && (
                        <span className="text-[10px] font-mono text-green-400">✓ Available</span>
                      )}
                    </div>
                  </div>
                )}

                {/* VNet Address Spaces */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[11px] font-mono text-zinc-400 tracking-widest">
                      VNET ADDRESS SPACES
                      {loadingAddresses && (
                        <span className="ml-2 text-zinc-600 normal-case font-normal">auto-filling...</span>
                      )}
                    </label>
                    <button
                      type="button"
                      onClick={addVnetBlock}
                      className="text-[10px] font-mono text-[#ff7900] hover:text-[#e86e00] border border-[#ff7900]/20 hover:border-[#ff7900]/40 px-2 py-0.5 rounded transition-all"
                    >
                      + ADD
                    </button>
                  </div>
                  <div className="space-y-2">
                    {vnetBlocks.map((block, i) => {
                      const v = vnetValidations[block.id] ?? null;
                      return (
                        <div key={block.id}>
                          <div className="flex items-center gap-2">
                            <span className="text-zinc-600 font-mono text-xs w-4 flex-shrink-0">{i + 1}.</span>
                            <input
                              value={block.address}
                              onChange={(e) => updateVnetBlock(block.id, e.target.value)}
                              placeholder="e.g. 10.40.0.0/22"
                              className={getCidrInputCls(block.address, v)}
                            />
                            {vnetBlocks.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeVnetBlock(block.id)}
                                className="text-zinc-600 hover:text-red-400 transition-colors flex-shrink-0 text-sm"
                              >
                                ✕
                              </button>
                            )}
                          </div>
                          <ValidationMsg result={v} />
                          {block.address && !v?.message && (
                            <p className="text-[10px] font-mono text-green-400 mt-1">✓ Valid CIDR</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-[10px] font-mono text-zinc-600 mt-1.5">
                    Use /22 blocks (e.g. 10.40.0.0/22). Must start with 10.
                  </p>
                </div>

                {/* Subnets */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[11px] font-mono text-zinc-400 tracking-widest">
                      SUBNETS
                      {loadingSubnets && (
                        <span className="ml-2 text-zinc-600 normal-case font-normal">auto-filling...</span>
                      )}
                    </label>
                    <button
                      type="button"
                      onClick={addSubnet}
                      className="text-[10px] font-mono text-[#ff7900] hover:text-[#e86e00] border border-[#ff7900]/20 hover:border-[#ff7900]/40 px-2 py-0.5 rounded transition-all"
                    >
                      + ADD
                    </button>
                  </div>

                  <div className="border border-[#1e1e1e] rounded-lg overflow-visible">
                    {/* Header */}
                    <div className="grid grid-cols-12 gap-2 px-3 py-2 bg-[#111] border-b border-[#1e1e1e]">
                      <div className="col-span-4 text-[10px] font-mono text-zinc-600 tracking-widest">ADDRESS</div>
<div className="col-span-3 text-[10px] font-mono text-zinc-600 tracking-widest">TYPE</div>
<div className="col-span-3 text-[10px] font-mono text-zinc-600 tracking-widest">SUBNET NAME</div>
<div className="col-span-2" />
                    </div>

                    {subnets.map((subnet, i) => {
                      const v = subnetValidations[subnet.id] ?? null;
                      const rowErr  = v?.severity === "error";
                      const rowWarn = v?.severity === "warning";
                      return (
                        <div
                          key={subnet.id}
                          className={`border-b border-[#1a1a1a] last:border-0 transition-colors ${
                            rowErr ? "bg-red-500/5" : rowWarn ? "bg-yellow-500/5" : "hover:bg-[#0d0d0d]"
                          }`}
                        >
                          <div className="grid grid-cols-12 gap-2 px-3 py-2 items-center">
                            <div className="col-span-4">
                              <input
                                value={subnet.subnetAddress}
                                onChange={(e) => updateSubnet(subnet.id, "subnetAddress", e.target.value)}
                                placeholder="10.40.0.0/24"
                                className={`w-full bg-[#0a0a0a] rounded px-2 py-1.5 text-xs text-white font-mono placeholder:text-zinc-700 focus:outline-none transition-colors border ${
                                  rowErr
                                    ? "border-red-500/50 focus:border-red-500"
                                    : rowWarn
                                    ? "border-yellow-500/50 focus:border-yellow-500"
                                    : subnet.subnetAddress
                                    ? "border-green-500/30 focus:border-green-500"
                                    : "border-[#2a2a2a] focus:border-[#ff7900]"
                                }`}
                              />
                            </div>
                            <div className="col-span-3">
                              <div className="relative">
                                <select
                                  value={subnet.subnetType}
                                  onChange={(e) => handleSubnetTypeChange(subnet.id, e.target.value)}
                                  className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded px-2 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-[#ff7900] transition-colors appearance-none"
                                >
                                  {(config?.subnetTypes ?? []).map((st) => (
                                    <option key={st.id} value={st.name}>{st.name}</option>
                                  ))}
                                </select>
                                <div className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-zinc-600 text-[10px]">▾</div>
                              </div>
                            </div>
                            <div className="col-span-3">
                            <div className="w-full bg-[#080808] border border-[#1a1a1a] rounded px-2 py-1.5 text-xs font-mono truncate"
                                title={vnetNamePreview ? `${vnetNamePreview}-sub${String(i + 1).padStart(5, "0")}-${subnet.subnetType}` : ""}>
                                {vnetNamePreview
                                ? <span className="text-zinc-400">{vnetNamePreview}-sub{String(i + 1).padStart(5, "0")}-{subnet.subnetType}</span>
                                : <span className="text-zinc-700">auto-generated</span>
                                }
                            </div>
                            </div>
                            <div className="col-span-2 flex justify-end">
                              <button
                                type="button"
                                onClick={() => removeSubnet(subnet.id)}
                                disabled={subnets.length <= 1}
                                className="text-zinc-600 hover:text-red-400 disabled:opacity-20 disabled:cursor-not-allowed transition-colors text-xs px-1"
                                title="Remove subnet"
                              >
                                ✕
                              </button>
                            </div>
                          </div>
                          {/* Inline validation message */}
                          {v?.message && (
                            <div className={`px-3 pb-2 text-[10px] font-mono flex items-center gap-1 ${
                              rowErr ? "text-red-400" : "text-yellow-400"
                            }`}>
                              <span>{rowErr ? "✕" : "⚠"}</span>
                              {v.message}
                            </div>
                          )}
                          {subnet.subnetAddress && !v?.message && (
                            <div className="px-3 pb-2 text-[10px] font-mono text-green-400 flex items-center gap-1">
                              <span>✓</span> Valid subnet
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between mt-1.5">
                    <p className="text-[10px] font-mono text-zinc-600">
                      Max 2 subnets per type. Leave address blank to skip.
                    </p>
                    <p className="text-[10px] font-mono text-zinc-600">
                      {subnets.length} subnet{subnets.length !== 1 ? "s" : ""} defined
                    </p>
                  </div>
                </div>

                {/* Error summary */}
                {(hasVnetErrors || hasSubnetErrors || vnetNameError) && (
                  <div className="bg-red-500/5 border border-red-500/20 rounded-lg px-3 py-2.5">
                    <p className="text-xs font-mono text-red-400 font-semibold mb-1">Issues to resolve:</p>
                    {vnetNameError && (
                      <p className="text-[11px] font-mono text-red-300">• VNet name: {vnetNameError}</p>
                    )}
                    {hasVnetErrors && (
                      <p className="text-[11px] font-mono text-red-300">
                        • {Object.values(vnetValidations).filter((v) => v.severity === "error").length} VNet address error(s)
                      </p>
                    )}
                    {hasSubnetErrors && (
                      <p className="text-[11px] font-mono text-red-300">
                        • {Object.values(subnetValidations).filter((v) => v.severity === "error").length} subnet error(s)
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── Submit ── */}
        <div className="flex items-center justify-between pt-2 border-t border-[#1a1a1a]">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="text-zinc-500 hover:text-white font-mono text-xs transition-colors"
          >
            ← Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || !selectedProjectId || !resourceType || hasVnetErrors || hasSubnetErrors || !!vnetNameError}
            className="bg-[#ff7900] hover:bg-[#e86e00] disabled:opacity-30 disabled:cursor-not-allowed text-black font-bold font-mono text-xs px-8 py-2.5 rounded-lg transition-all tracking-widest shadow-lg shadow-[#ff7900]/20"
          >
            {submitting ? (
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                SUBMITTING...
              </span>
            ) : (
              "SUBMIT REQUEST →"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}