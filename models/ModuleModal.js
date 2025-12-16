const mongoose = require("mongoose");

const accessSchema = new mongoose.Schema({
  submodule: { type: String },
  submodules_functionality: [{ type: String }],
});

const moduleSchema = new mongoose.Schema({
  module: { type: String },
  access: { type: [accessSchema],default:null },
  module_functionality: [{ type: String,default:null }],

  //   lastModifiedBy: { type: String, required: true },
  //   lastModifiedOn: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Module", moduleSchema);
