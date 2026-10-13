const nodemailer = require('nodemailer');

const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// ── Email de verificación de cuenta ─────────────────────────────────────────
const sendVerificationEmail = async (email, code) => {
  const transporter = createTransporter();

  const mailOptions = {
    from: `"Atelier Boutique" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `${code} es tu código de verificación — Atelier`,
    html: `
      <div style="background-color: #FBF8F3; padding: 40px 20px; font-family: 'Times New Roman', serif; color: #382923; max-width: 500px; margin: 0 auto; border-radius: 12px; border: 1px solid #EBE0D6;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="font-size: 26px; letter-spacing: 4px; text-transform: uppercase; margin: 0; color: #382923;">Atelier</h1>
          <p style="font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #7D6E65; margin-top: 4px;">Maison & Boutique</p>
        </div>
        
        <p style="font-size: 15px; line-height: 1.6; color: #382923; text-align: center;">
          Gracias por iniciar tu registro. Utiliza el siguiente código de seguridad para verificar tu cuenta:
        </p>

        <div style="background-color: #FFFFFF; border: 1px dashed #7D6E65; border-radius: 8px; padding: 18px; margin: 24px auto; text-align: center; width: fit-content;">
          <span style="font-family: monospace, sans-serif; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #382923;">
            ${code}
          </span>
        </div>

        <p style="font-size: 12px; text-align: center; color: #7D6E65; margin-top: 20px;">
          Este código es válido por <strong>15 minutos</strong>. Si no solicitaste este registro, desestima este mensaje.
        </p>

        <hr style="border: none; border-top: 1px solid #EBE0D6; margin: 24px 0;" />
        <p style="font-size: 10px; text-align: center; color: #B5A69C;">
          Atelier Boutique &bull; Acceso seguro con verificación de dos pasos
        </p>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`[Email Service] Código de verificación enviado con éxito a: ${email}`);
  } catch (error) {
    console.error(`[Email Service] Error enviando correo a ${email}:`, error.message);
    throw error;
  }
};

// ── Email de recuperación de contraseña ─────────────────────────────────────
const sendPasswordResetEmail = async (email, code) => {
  const transporter = createTransporter();

  const mailOptions = {
    from: `"Atelier Boutique" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `${code} — Recuperación de contraseña · Atelier`,
    html: `
      <div style="background-color: #FBF8F3; padding: 40px 20px; font-family: 'Times New Roman', serif; color: #382923; max-width: 500px; margin: 0 auto; border-radius: 12px; border: 1px solid #EBE0D6;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="font-size: 26px; letter-spacing: 4px; text-transform: uppercase; margin: 0; color: #382923;">Atelier</h1>
          <p style="font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #7D6E65; margin-top: 4px;">Maison & Boutique</p>
        </div>

        <p style="font-size: 15px; line-height: 1.6; color: #382923; text-align: center;">
          Recibimos una solicitud para restablecer la contraseña de tu cuenta. Utiliza el siguiente código:
        </p>

        <div style="background-color: #FFFFFF; border: 1px dashed #C0A080; border-radius: 8px; padding: 18px; margin: 24px auto; text-align: center; width: fit-content;">
          <span style="font-family: monospace, sans-serif; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #8B4513;">
            ${code}
          </span>
        </div>

        <p style="font-size: 13px; text-align: center; color: #382923; margin-top: 8px;">
          Este código es válido por <strong>15 minutos</strong>.
        </p>

        <p style="font-size: 12px; text-align: center; color: #7D6E65; margin-top: 16px;">
          Si <strong>no</strong> solicitaste restablecer tu contraseña, ignorá este mensaje. Tu cuenta permanece segura.
        </p>

        <hr style="border: none; border-top: 1px solid #EBE0D6; margin: 24px 0;" />
        <p style="font-size: 10px; text-align: center; color: #B5A69C;">
          Atelier Boutique &bull; Seguridad de cuenta
        </p>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`[Email Service] Código de recuperación enviado con éxito a: ${email}`);
  } catch (error) {
    console.error(`[Email Service] Error enviando email de recuperación a ${email}:`, error.message);
    throw error;
  }
};

module.exports = { sendVerificationEmail, sendPasswordResetEmail };