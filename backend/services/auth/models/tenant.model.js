import mongoose from "mongoose";

const allowedDomainSchema = new mongoose.Schema(
  {
    domain: { type: String, required: true, trim: true },
    label: { type: String, default: "", trim: true },
    enabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const tenantSchema = new mongoose.Schema(
  {
    tenantNumber: { type: Number, default: 1, index: true },
    name: { type: String, required: true, default: "My Organisation", trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    allowedDomains: { type: [allowedDomainSchema], default: [] },
    createdBy: { type: String, default: null },
  },
  { timestamps: true }
);

const Tenant = mongoose.model("Tenant", tenantSchema);

export async function ensureDefaultTenant() {
  let tenant = await Tenant.findOne({ slug: "my-organisation" });
  if (!tenant) {
    tenant = await Tenant.create({
      tenantNumber: 1,
      name: "My Organisation",
      slug: "my-organisation",
      allowedDomains: [
        { domain: "http://localhost:5173", label: "Local Frontend", enabled: true },
      ],
    });
  }
  return tenant;
}

export default Tenant;
