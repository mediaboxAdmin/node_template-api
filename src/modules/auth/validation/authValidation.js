const yup = require("yup")

const loginSchema = yup.object({
   email: yup
      .string()
      .email("Email invalide")
      .required("L'email est obligatoire")
      .min(1, "L'email est obligatoire")
      .max(100, "La valeur de ce champ doit être comprise entre 1 et 100"),
   password: yup.string().required("Le mot de passe est obligatoire"),
})

const getNewAccessTokenSchema = yup.object({
   accessToken: yup.string().required(),
   refreshToken: yup.string().required(),
})

const getInfoByEmailSchema = yup.object({
   email: yup.string().required("L'email est obligatoire"),
})

const checkOTPSchema = yup.object({
   OTP: yup.string().required("L'otp est obligatoire"),
})

const changePWDSchema = yup.object({
   newPwd: yup
      .string()
      .required("Le mot de passe est obligatoire")
      .min(4, "Le mot de passe doit être compris entre 4 et 16 caractères")
      .max(16, "Le mot de passe doit être compris entre 4 et 16 caractères"),
   confirmPwd: yup
      .string()
      .required("Le mot de passe est obligatoire")
      .oneOf([yup.ref("newPwd")], "Deux mot de passe ne sont pas identiques")
      .min(4, "Le mot de passe doit être compris entre 4 et 16 caractères")
      .max(16, "Le mot de passe doit être compris entre 4 et 16 caractères"),
})

module.exports = {
   loginSchema,
   getNewAccessTokenSchema,
   getInfoByEmailSchema,
   checkOTPSchema,
   changePWDSchema,
}
