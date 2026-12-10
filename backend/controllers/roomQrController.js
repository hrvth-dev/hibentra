
"use strict";

const QRCode = require("qrcode");
const { Room } = require("../models");

const getRoomQRCode = async (req, res, next) => {
  try {
    const roomId = Number(req.params.id);

    if (!Number.isSafeInteger(roomId) || roomId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Érvénytelen helyiségazonosító."
      });
    }

    const room = await Room.findByPk(roomId);

    if (!room) {
      return res.status(404).json({
        success: false,
        message: "A helyiség nem található."
      });
    }

    if (!room.isActive) {
      return res.status(400).json({
        success: false,
        message: "Inaktív helyiséghez nem generálható QR-kód."
      });
    }

    const frontendUrl = process.env.FRONTEND_URL;

    if (!frontendUrl) {
      return res.status(500).json({
        success: false,
        message: "Hiányzik a FRONTEND_URL konfiguráció."
      });
    }

    const baseUrl = new URL(frontendUrl);

    if (!["http:", "https:"].includes(baseUrl.protocol)) {
      return res.status(500).json({
        success: false,
        message: "A FRONTEND_URL nem megfelelő."
      });
    }

    const reportUrl = new URL(
      `/report/room/${room.id}`,
      baseUrl
    ).toString();

    const qrCode = await QRCode.toDataURL(reportUrl, {
      errorCorrectionLevel: "H",
      type: "image/png",
      width: 400,
      margin: 3,
      color: {
        dark: "#172343",
        light: "#FFFFFF"
      }
    });

    return res.status(200).json({
      success: true,
      message: "QR-kód sikeresen generálva.",
      data: {
        roomId: room.id,
        building: room.building,
        roomNumber: room.roomNumber,
        description: room.description,
        reportUrl,
        qrCode
      }
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRoomQRCode
};
