const mongoose = require("mongoose");
const accessSchema = new mongoose.Schema({
  submodule: { type: String },
  submodules_functionality: [{ type: String }],
});

const moduleManageSchema = new mongoose.Schema({
  module: { type: String, required: true },
  access: { type: [accessSchema], default: [] },
  module_functionality: [{ type: String, default: [] }],
});

const roleSchema = new mongoose.Schema({
  role: { type: String, required: true, enum: ["admin", "super_admin", "department_placement_coordinator", "hod", "student", "principal", "placement_directors"] },
  institution: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", required: true },
  module_manage: { type: [moduleManageSchema], default: [] },
  startRemovalTime: { type: Date },
  endRemovalTime: { type: Date },
  remove_submodules: [{ type: String }],
});

module.exports = mongoose.model("Role", roleSchema);
