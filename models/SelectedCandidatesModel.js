const mongoose = require('mongoose');

const SelectedCandidateSchema = new mongoose.Schema({
    drive: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Drive-demo",
        required: true
    },
    selectedCandidates: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "PlacementRegister",
    }],
    selectedCandidateCount: {
        type: Number,
        default: 0,
    },
    message: {
        type: String,
        required: true
    },
    createdAt: {
        type: Date,
        default: new Date(),
    },
    createdBy: {
        type: String,
        required: true
    },
   
});

module.exports = mongoose.model("SelectedCandidate", SelectedCandidateSchema);
