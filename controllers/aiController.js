import axios from "axios";
import Chat from "../models/Chat.js";
import User from "../models/User.js";
export const chatWithAI = async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({
        success: false,
        message: "Prompt is required",
      });
    }
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    if (user.plan !== "Pro" && user.credits <= 0) {
      return res.status(400).json({
        success: false,
        message: "No credits left. Upgrade to Pro.",
      });
    }
    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: "openrouter/free",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
        },
      },
    );
    const reply = response.data.choices[0].message.content;
    await Chat.create({
      user: req.user.userId,
      prompt,
      reply,
    });
    if (user.plan !== "Pro") {
      user.credits -= 1;
      await user.save();
    }
    res.status(200).json({
      success: true,
      reply,
      credits: user.credits,
    });
  } catch (error) {
    console.log(error.response?.data || error.message);
    res.status(500).json({
      success: false,
      error: error.response?.data || error.message,
    });
  }
};
export const generateImage = async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt || !prompt.trim()) {
      return res.status(400).json({
        success: false,
        message: "Prompt is required",
      });
    }

    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.plan !== "Pro" && user.credits <= 0) {
      return res.status(400).json({
        success: false,
        message: "No credits left",
      });
    }

    const imageUrl =
      `https://gen.pollinations.ai/image/${encodeURIComponent(prompt.trim())}` +
      `?model=black-forest-labs/flux.1-schnell`;

    const response = await axios.get(imageUrl, {
      headers: {
        Authorization: `Bearer ${process.env.POLLINATIONS_API_KEY}`,
      },
      responseType: "arraybuffer",
      timeout: 120000,
    });

    const contentType =
      response.headers["content-type"] || "image/jpeg";

    const imageBase64 = Buffer.from(response.data).toString("base64");

    const image = `data:${contentType};base64,${imageBase64}`;

    await Chat.create({
      user: req.user.userId,
      prompt,
      type: "image",
      image,
    });

    if (user.plan !== "Pro") {
      user.credits -= 1;
      await user.save();
    }

    return res.status(200).json({
      success: true,
      image,
      credits: user.credits,
    });

  } catch (error) {
    console.log("POLLINATIONS IMAGE ERROR:");
    console.log("Status:", error.response?.status);
    console.log("Message:", error.message);

    return res.status(500).json({
      success: false,
      message: "Image generation failed",
      error: error.message,
    });
  }
};

export const getHistory = async (req, res) => {
  try {
    const chats = await Chat.find({
      user: req.user.userId,
    }).sort({ createdAt: 1 });
    res.status(200).json({
      success: true,
      chats,
    });
  } catch (error) {
    console.log(error.message);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
export const generateCode = async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({
        success: false,
        message: "Prompt is required",
      });
    }
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    if (user.plan !== "Pro" && user.credits <= 0) {
      return res.status(400).json({
        success: false,
        message: "No credits left",
      });
    }
    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: "openrouter/free",
        messages: [
          {
            role: "system",
            content:
              "You are an expert programmer. Return only clean code with explanation.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
        },
      },
    );
    const reply = response.data.choices[0].message.content;
    if (user.plan !== "Pro") {
      user.credits -= 1;
      await user.save();
    }
    res.json({
      success: true,
      reply,
      credits: user.credits,
    });
  } catch (error) {
    console.log(error.response?.data || error.message);
    res.status(500).json({
      success: false,
      message: "Code generation failed",
    });
  }
};
