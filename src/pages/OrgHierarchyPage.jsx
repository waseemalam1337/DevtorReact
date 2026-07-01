import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchEmployeeHierarchy } from "../services/employeesApi";
import { getRoleLabel } from "../utils/roleLabels";
import { hasRole } from "../utils/roles";
import { isFullHierarchyRole } from "../utils/permissions";
import "../styles/employees.css";
import "../styles/org-hierarchy-page.css";
import "../styles/dashboard.css";

function getInitials(name) {
  if (!name) return "?";
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function EmployeeNodeCard({ node }) {
  const isInactive = node.status && node.status !== "active";

  return (
    <div
      className={`org-node-card${isInactive ? " org-node-card--inactive" : ""}`}
    >
      <div className="org-node-avatar">{getInitials(node.name)}</div>
      <div className="org-node-body">
        <div className="org-node-name">{node.name}</div>
        {node.designation && (
          <div className="org-node-designation">{node.designation}</div>
        )}
        <div className="org-node-meta">
          {node.employeeCode && (
            <span className="org-node-code">{node.employeeCode}</span>
          )}
          {node.departmentName && <span>{node.departmentName}</span>}
          {node.role && (
            <span className="org-node-role">{getRoleLabel(node.role)}</span>
          )}
        </div>
        {isInactive && <span className="org-node-status">{node.status}</span>}
      </div>
    </div>
  );
}

function OrgTreeNode({ node, isRoot = false }) {
  const activeChildren = (node.children ?? []).filter(
    (child) => child.status?.toLowerCase() === "active",
  );
  const hasChildren = activeChildren.length > 0;

  return (
    <li
      className={[
        "org-tree-item",
        isRoot ? "org-tree-item--root" : "",
        hasChildren ? "org-tree-item--branch" : "org-tree-item--leaf",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="org-tree-card-wrap">
        <EmployeeNodeCard node={node} />
      </div>
      {hasChildren && (
        <ul className="org-tree-children">
          {activeChildren.map((child) => (
            <OrgTreeNode key={child.id} node={child} />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function OrgHierarchyPage({ user }) {
  const isSuperAdmin = hasRole(user?.role, "superadmin");
  const isFullCompanyView = isFullHierarchyRole(user);

  const [data, setData] = useState(null);
  const [companyId, setCompanyId] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const chartWrapRef = useRef(null);

  const centerChartScroll = useCallback(() => {
    const wrap = chartWrapRef.current;
    if (!wrap) return;
    const offset = Math.max(0, (wrap.scrollWidth - wrap.clientWidth) / 2);
    wrap.scrollLeft = offset;
  }, []);

  const loadHierarchy = useCallback(
    async (selectedCompanyId) => {
      setLoading(true);
      setError("");
      try {
        const result = await fetchEmployeeHierarchy(
          selectedCompanyId ? Number(selectedCompanyId) : undefined,
        );

        setData(result);
        setEmployeeId("");
        if (isSuperAdmin && result.companies?.length) {
          const resolvedId = result.companyId ?? result.companies[0]?.id;
          if (resolvedId) {
            setCompanyId(String(resolvedId));
          }
        }
      } catch (err) {
        setError(err.message || "Failed to load organization hierarchy.");
        setData(null);
      } finally {
        setLoading(false);
      }
    },
    [isSuperAdmin],
  );

  useEffect(() => {
    loadHierarchy(companyId || undefined);
  }, [companyId, loadHierarchy]);

  function handleCompanyChange(event) {
    setCompanyId(event.target.value);
  }

  function handleEmployeeChange(event) {
    setEmployeeId(event.target.value);
  }

  const roots =
    data?.roots?.filter(
      (child) => child.status?.toLowerCase() === "active".toLowerCase(),
    ) ?? [];
  const hasEmployees = (data?.totalEmployees ?? 0) > 0;

  const employeeOptions = useMemo(() => {
    const list = [];

    function visit(node) {
      list.push({
        id: node.id,
        name: node.name ?? "Unknown",
        employeeCode: node.employeeCode ?? null,
      });
      (node.children ?? []).forEach(visit);
    }

    roots.forEach(visit);
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }, [roots]);

  const filteredRoots = useMemo(() => {
    if (!employeeId) return roots;

    const targetId = Number(employeeId);
    if (!Number.isFinite(targetId)) return roots;

    function findById(node) {
      if (node.id === targetId) return node;
      for (const child of node.children ?? []) {
        const found = findById(child);
        if (found) return found;
      }
      return null;
    }

    for (const root of roots) {
      const found = findById(root);
      if (found) return [found];
    }

    return roots;
  }, [roots, employeeId]);

  useEffect(() => {
    if (loading || error || filteredRoots.length === 0) return;
    const frame = window.requestAnimationFrame(() => {
      centerChartScroll();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [loading, error, filteredRoots, centerChartScroll]);

  return (
    <div className="org-hierarchy-page">
      <div className="org-hierarchy-header">
        <div>
          <h1 className="page-title">Organization Hierarchy</h1>
          <p className="page-subtitle">
            {isFullCompanyView || !data?.scopedToViewer
              ? `Full organization chart for ${data?.companyName || "your company"}`
              : `Your team view for ${data?.companyName || "your company"}`}
            {hasEmployees ? ` · ${data.totalEmployees} employees` : ""}
          </p>
        </div>

        <div className="employees-filter-form org-hierarchy-filters">
          {isSuperAdmin && (data?.companies?.length ?? 0) > 0 && (
            <div className="org-filter-group">
              <label className="form-label" htmlFor="org-company">
                Company
              </label>
              <select
                id="org-company"
                className="form-select"
                value={companyId}
                onChange={handleCompanyChange}
              >
                {data.companies.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="org-filter-group">
            <label className="form-label" htmlFor="org-employee">
              Employee
            </label>
            <select
              id="org-employee"
              className="form-select"
              value={employeeId}
              onChange={handleEmployeeChange}
            >
              <option value="">All Employees</option>
              {employeeOptions.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.name}
                  {employee.employeeCode ? ` (${employee.employeeCode})` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading && (
        <div className="org-hierarchy-loading">
          <i
            className="fa-solid fa-spinner fa-spin"
            style={{ marginRight: 8 }}
          />
          Loading hierarchy…
        </div>
      )}

      {!loading && error && (
        <div className="employees-error">
          <p>{error}</p>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => loadHierarchy(companyId || undefined)}
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && !hasEmployees && (
        <div className="org-hierarchy-empty">
          <i className="fa-solid fa-sitemap" />
          <p>No active employees found for this company.</p>
        </div>
      )}

      {!loading && !error && hasEmployees && roots.length === 0 && (
        <div className="org-hierarchy-empty">
          <i className="fa-solid fa-sitemap" />
          <p>No reporting relationships configured yet.</p>
        </div>
      )}

      {!loading && !error && filteredRoots.length > 0 && (
        <div className="org-hierarchy-chart-wrap" ref={chartWrapRef}>
          {data?.scopedToViewer && (
            <p className="org-hierarchy-hint">
              Showing your manager, teammates, and people who report to you.
            </p>
          )}
          {!data?.scopedToViewer && !employeeId && filteredRoots.length > 1 && (
            <p className="org-hierarchy-hint">
              Employees without a manager are shown in separate trees below.
            </p>
          )}
          <p className="org-hierarchy-scroll-hint">
            <i className="fa-solid fa-arrows-left-right" aria-hidden="true" />
            Scroll horizontally to view the full organization chart
          </p>
          <div className="org-hierarchy-chart">
            {filteredRoots.map((root) => (
              <div key={root.id} className="org-tree-root">
                <ul className="org-tree">
                  <OrgTreeNode node={root} isRoot />
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
