import Tenant, { ensureDefaultTenant } from "../models/tenant.model.js";
import User from "../models/user.model.js";
import { getPermissionsForRole, PERMISSIONS, ROLE_PERMISSIONS } from "../config/permissions.js";
import { syncUserSession } from "./auth.controller.js";

function normalizeDomain(raw) {
  const value = String(raw || "").trim();
  if (!value) return "";
  return value.replace(/\/+$/, "");
}

export const getCurrentTenant = async (req, res) => {
  try {
    const tenantId = req.headers["x-tenant-id"];
    let tenant = tenantId ? await Tenant.findById(tenantId).lean() : null;
    if (!tenant) {
      tenant = (await ensureDefaultTenant()).toObject();
    }
    return res.status(200).json(tenant);
  } catch (error) {
    return res.status(500).json({ message: `get tenant error: ${error.message}` });
  }
};

export const updateCurrentTenant = async (req, res) => {
  try {
    const tenantId = req.headers["x-tenant-id"];
    const name = String(req.body?.name || "").trim();
    if (!name) {
      return res.status(400).json({ message: "Tenant name is required" });
    }
    const tenant = tenantId
      ? await Tenant.findByIdAndUpdate(tenantId, { name }, { new: true })
      : await ensureDefaultTenant();
    if (!tenant) {
      return res.status(404).json({ message: "Tenant not found" });
    }
    if (!tenantId) {
      tenant.name = name;
      await tenant.save();
    }
    return res.status(200).json(tenant);
  } catch (error) {
    return res.status(500).json({ message: `update tenant error: ${error.message}` });
  }
};

export const addAllowedDomain = async (req, res) => {
  try {
    const tenantId = req.headers["x-tenant-id"];
    const domain = normalizeDomain(req.body?.domain);
    const label = String(req.body?.label || "").trim();
    if (!domain) {
      return res.status(400).json({ message: "Domain is required" });
    }

    const tenant = tenantId ? await Tenant.findById(tenantId) : await ensureDefaultTenant();
    if (!tenant) {
      return res.status(404).json({ message: "Tenant not found" });
    }

    const duplicate = tenant.allowedDomains.some(
      (d) => d.domain.toLowerCase() === domain.toLowerCase()
    );
    if (duplicate) {
      return res.status(409).json({ message: "Domain already exists" });
    }

    tenant.allowedDomains.push({ domain, label, enabled: req.body?.enabled !== false });
    await tenant.save();
    return res.status(201).json(tenant.allowedDomains);
  } catch (error) {
    return res.status(500).json({ message: `add allowed domain error: ${error.message}` });
  }
};

export const updateAllowedDomain = async (req, res) => {
  try {
    const tenantId = req.headers["x-tenant-id"];
    const { domainId } = req.params;
    const tenant = tenantId ? await Tenant.findById(tenantId) : await ensureDefaultTenant();
    if (!tenant) {
      return res.status(404).json({ message: "Tenant not found" });
    }

    const entry = tenant.allowedDomains.id(domainId);
    if (!entry) {
      return res.status(404).json({ message: "Allowed domain not found" });
    }

    if (req.body?.domain !== undefined) {
      const domain = normalizeDomain(req.body.domain);
      if (!domain) return res.status(400).json({ message: "Domain cannot be empty" });
      entry.domain = domain;
    }
    if (req.body?.label !== undefined) {
      entry.label = String(req.body.label).trim();
    }
    if (req.body?.enabled !== undefined) {
      entry.enabled = Boolean(req.body.enabled);
    }

    await tenant.save();
    return res.status(200).json(entry);
  } catch (error) {
    return res.status(500).json({ message: `update allowed domain error: ${error.message}` });
  }
};

export const deleteAllowedDomain = async (req, res) => {
  try {
    const tenantId = req.headers["x-tenant-id"];
    const { domainId } = req.params;
    const tenant = tenantId ? await Tenant.findById(tenantId) : await ensureDefaultTenant();
    if (!tenant) {
      return res.status(404).json({ message: "Tenant not found" });
    }

    const entry = tenant.allowedDomains.id(domainId);
    if (!entry) {
      return res.status(404).json({ message: "Allowed domain not found" });
    }

    entry.deleteOne();
    await tenant.save();
    return res.status(200).json({ deleted: true, id: domainId });
  } catch (error) {
    return res.status(500).json({ message: `delete allowed domain error: ${error.message}` });
  }
};

export const listTenantAccounts = async (req, res) => {
  try {
    const tenantId = req.headers["x-tenant-id"];
    const filter = tenantId ? { $or: [{ tenantId }, { tenantId: { $exists: false } }] } : {};
    const users = await User.find(filter).sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      accounts: users,
      roles: Object.keys(ROLE_PERMISSIONS),
      permissionsCatalog: PERMISSIONS,
    });
  } catch (error) {
    return res.status(500).json({ message: `list accounts error: ${error.message}` });
  }
};

export const updateAccountRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role, permissions } = req.body || {};
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "Account not found" });
    }

    if (role !== undefined) {
      if (!Object.keys(ROLE_PERMISSIONS).includes(role)) {
        return res.status(400).json({ message: `Invalid role: ${role}` });
      }
      user.role = role;
      user.permissions = Array.isArray(permissions)
        ? permissions.filter((p) => PERMISSIONS.includes(p))
        : getPermissionsForRole(role);
    } else if (Array.isArray(permissions)) {
      user.permissions = permissions.filter((p) => PERMISSIONS.includes(p));
    }

    await user.save();
    await syncUserSession(user);
    return res.status(200).json(user);
  } catch (error) {
    return res.status(500).json({ message: `update account role error: ${error.message}` });
  }
};
