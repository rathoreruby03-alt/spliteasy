
import mongoose from "mongoose";

const groupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    members: {
      type: [
        {
          type: String,
          trim: true,
          required: true,
        },
      ],
      validate: {
        validator: function (members) {
          return members.length >= 2 && members.length <= 6;
        },
        message: "A group must have between 2 and 6 members.",
      },
    },
  },
  { timestamps: true }
);

const Group = mongoose.model("Group", groupSchema);

export default Group;
