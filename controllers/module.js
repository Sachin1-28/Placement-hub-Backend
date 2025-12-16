const Module = require("../models/ModuleModal");

exports.createModules = async (req, res) => {
  try {
    const { module, access, module_functionality } = req.body;

    // Check if the module name already exists
    const existingModule = await Module.findOne({ module });
    if (existingModule) {
      return res.status(403).json({
        message: [{ key: "error", value: "Module Name already exists" }],
      });
    }

    // Check required fields
   

    // Create new Module object
    const newModule = new Module({
      module,
      access,
      module_functionality,
    });

    await newModule.save();

    return res.status(201).json({
      message: [{ key: "Success", value: "Module Added Successfully" }],
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ message: [{ key: "error", value: "Internal server error" }] });
  }
};

exports.getAllModule = async (req, res) => {
  try {
    const modules = await Module.find();
 
    return res.status(200).json({
      message: [{ key: "success", value: "modules Retrieved successfully" }],
      getAllModules: modules,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ message: [{ key: "error", value: "Internal server error" }] });
  }
};
 
exports.getModuleById = async (req, res) => {
  const { id } = req.params;
  try {
    const module = await Module.findById(id);
    if (!module) {
      return res
        .status(404)
        .json({ message: [{ key: "error", value: "Module not found" }] });
    }
 
    return res.status(200).json({
      message: [
        { key: "success", value: "Module Id based Retrieved successfully" },
      ],
      moduleById: module,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ message: [{ key: "error", value: "Internal server error" }] });
  }
};
 
exports.updateModule = async (req, res) => {
  const { id } = req.params;
  const { module, access, module_functionality } = req.body;

  try {
    const modules = await Module.findById(id);
    if (!modules) {
      return res
        .status(404)
        .json({ message: [{ key: "error", value: "Module not found" }] });
    }

    // Validate required fields
    if (!module) {
      return res
        .status(400)
        .json({ message: [{ key: "error", value: "Required fields" }] });
    }

    modules.module = module;
    modules.access = access;
    modules.module_functionality = module_functionality;
    await modules.save();

    return res.status(200).json({
      message: [{ key: "success", value: "Module updated successfully" }],
      updated_modules: modules,
    });
  } catch (error) {
    console.error("Error updating module:", error);
    return res
      .status(500)
      .json({ message: [{ key: "error", value: "Internal server error" }] });
  }
}; 
exports.deleteModules = async (req, res) => {
  const { id } = req.params;
 
  try {
    const modules = await Module.findById(id);
 
    if (!modules) {
      return res
        .status(404)
        .json({ message: [{ key: "error", value: "modules not found" }] });
    }
 
    await Module.findByIdAndDelete(id);
 
    return res.status(200).json({
      message: [{ key: "success", value: "modules deleted successfully" }],
      deleted_module: modules,
    });
  } catch (error) {
    console.error("Error deleting modules:", error);
    return res
      .status(500)
      .json({ message: [{ key: "error", value: "Internal server error" }] });
  }
};
 