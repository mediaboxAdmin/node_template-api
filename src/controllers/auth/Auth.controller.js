const bcrypt = require("bcrypt")
const jwt = require("jsonwebtoken")

const Utilisateurs = require("../../models/Utilisateurs")
const UtilisateurToken = require("../../models/Utilisateurs_tokens")

const RESPONSE_CODES = require("../../constants/RESPONSE_CODES")

const { loginSchema, getNewAccessTokenSchema, changePWDSchema } = require("../../schemas/auth.schema")

const { formatYupErrors } = require("../../utils/helpers")

/**
 * Permet de vérifier la connexion d'un utilisateur
 * @author NIREMA ELOGE <nirema.eloge@mediabox.bi>
 * @param {express.Request} res
 * @param {express.Response} res
 */
const login = async (req, res) => {
   try {
      const { email, password, deviceInfo: deviceInfoStr } = req.body

      let deviceInfo

      if (deviceInfoStr) {
         deviceInfo = JSON.parse(deviceInfoStr)
      }

      try {
         await loginSchema.validate(req.body, { abortEarly: false })
      } catch (validationError) {
         const errors = formatYupErrors(validationError)

         return res.status(RESPONSE_CODES.UNPROCESSABLE_ENTITY).json({
            statusCode: RESPONSE_CODES.UNPROCESSABLE_ENTITY,
            httpStatus: RESPONSE_STATUS.UNPROCESSABLE_ENTITY,
            message: "Probleme de validation des donnees",
            result: errors,
         })
      }

      const userObject = await Utilisateurs.findOne({
         where: { EMAIL: email, IS_ACTIF: 1 },
         attributes: [
            "ID_UTILISATEUR",
            "PASSWORD",
            "ID_PROFIL",
            "TELEPHONE",
            "EMAIL",
            "NOM",
            "PRENOM",
            "IS_ACTIF",
            "IMAGE",
         ],
      })

      if (userObject) {
         const user = userObject.toJSON()

         const validPassword = await bcrypt.compare(password, user.PASSWORD)

         if (validPassword) {
            const tokenData = {
               user: user.ID_UTILISATEUR,
               ID_PROFIL: PROFILS.admin,
            }

            const token = generateToken(tokenData, TOKENS_CONFIG.APP_ACCESS_TOKEN_MAX_AGE)
            const JWT_REFRESH_PRIVATE_KEY = process.env.JWT_REFRESH_PRIVATE_KEY
            const refreshToken = jwt.sign(tokenData, JWT_REFRESH_PRIVATE_KEY, {
               expiresIn: TOKENS_CONFIG.REFRESH_TOKEN_MAX_AGE,
            })

            await UtilisateurToken.create({
               ID_UTILISATEUR: user.ID_UTILISATEUR,
               REFRESH_TOKEN: refreshToken,
               userAgent: deviceInfo?.userAgent,
               vendor: deviceInfo?.vendor,
               platform: deviceInfo?.platform,
               appCodeName: deviceInfo?.appCodeName,
               appName: deviceInfo?.appName,
               appVersion: deviceInfo?.appVersion,
               browserName: deviceInfo?.browserName,
               browserVersion: deviceInfo?.browserVersion,
               osName: deviceInfo?.osName,
               osVersion: deviceInfo?.osVersion,
               mobile: deviceInfo?.mobile,
            })

            const { PASSWORD, ...other } = user

            res.status(RESPONSE_CODES.CREATED).json({
               statusCode: RESPONSE_CODES.CREATED,
               httpStatus: RESPONSE_STATUS.CREATED,
               message: "Vous êtes connecté avec succès",
               result: {
                  ...other,
                  token,
                  REFRESH_TOKEN: refreshToken,
               },
            })
         } else {
            const errors = { main: ["Identifiants incorrects"] }
            res.status(RESPONSE_CODES.NOT_FOUND).json({
               statusCode: RESPONSE_CODES.NOT_FOUND,
               httpStatus: RESPONSE_STATUS.NOT_FOUND,
               message: "Utilisateur n'existe pas",
               result: errors,
            })
         }
      } else {
         const errors = { main: ["Identifiants incorrects"] }
         res.status(RESPONSE_CODES.NOT_FOUND).json({
            statusCode: RESPONSE_CODES.NOT_FOUND,
            httpStatus: RESPONSE_STATUS.NOT_FOUND,
            message: "Utilisateur n'existe pas",
            result: errors,
         })
      }
   } catch (error) {
      console.log(error)
      res.status(RESPONSE_CODES.INTERNAL_SERVER_ERROR).json({
         statusCode: RESPONSE_CODES.INTERNAL_SERVER_ERROR,
         httpStatus: RESPONSE_STATUS.INTERNAL_SERVER_ERROR,
         message: "Erreur interne du serveur, réessayer plus tard",
      })
   }
}

/**
 * Marque l'utilisateur comme deconnecte
 * @author Dukizwe Darcie <darcy@mediabox.bi>
 * @date 20/09/2023
 * @param {express.Request} req
 * @param {express.Response} res
 */
const logout = async (req, res) => {
   try {
      const { REFRESH_TOKEN, user } = req.body

      const sessionObject = await UtilisateurToken.findOne({
         where: {
            IS_ACTIVE: 1,
            REFRESH_TOKEN: REFRESH_TOKEN,
            ID_UTILISATEUR: user,
         },
         attributes: ["ID_UTILISATEUR_TOKEN"],
      })

      if (sessionObject) {
         const session = sessionObject.toJSON()
         await UtilisateurToken.update(
            {
               IS_ACTIVE: 0,
            },
            {
               where: {
                  ID_UTILISATEUR_TOKEN: session.ID_UTILISATEUR_TOKEN,
               },
            },
         )
      }
      res.status(RESPONSE_CODES.OK).json({
         statusCode: RESPONSE_CODES.OK,
         httpStatus: RESPONSE_STATUS.OK,
         message: "Utilisateur deconnecte avec succes",
      })
   } catch (error) {
      console.log(error)
      res.status(RESPONSE_CODES.INTERNAL_SERVER_ERROR).json({
         statusCode: RESPONSE_CODES.INTERNAL_SERVER_ERROR,
         httpStatus: RESPONSE_STATUS.INTERNAL_SERVER_ERROR,
         message: "Erreur interne du serveur, réessayer plus tard",
      })
   }
}

/**
 * Permet de retourner un nouveau access token
 * @param {express.Request} req
 * @param {express.Response} res
 * @author darcydev <darcy@mediabox.bi>
 * @date 20/09/2023
 */
const getNewAccessToken = async (req, res) => {
   try {
      const bearer = req.headers.authorization
      const bearerToken = bearer && bearer.split(" ")[1]
      const accessToken = bearerToken
      const refreshToken = req.headers["x-refresh-token"]
      const body = { accessToken, refreshToken }

      // --- Yup Validation Start ---
      try {
         await getNewAccessTokenSchema.validate(body, { abortEarly: false })
      } catch (validationError) {
         const errors = formatYupErrors(validationError)
         return res.status(422).json({ errors })
      }
      // --- Yup Validation End ---

      jwt.verify(
         refreshToken,
         process.env.JWT_REFRESH_PRIVATE_KEY || DEFAULT_JWT_REFRESH_PRIVATE_KEY,
         async (error) => {
            try {
               if (error) {
                  return res.status(422).json({ message: "Invalid refresh token", authStatus: req.authStatus })
               }
               const userObject = await UtilisateurToken.findOne({
                  attributes: ["ID_UTILISATEUR_TOKEN"],
                  where: {
                     REFRESH_TOKEN: refreshToken,
                     IS_ACTIVE: 1,
                  },
                  include: [
                     {
                        model: Utilisateurs,
                        required: true,
                        as: "utilisateur",
                        attributes: ["ID_UTILISATEUR"],
                     },
                  ],
               })
               if (!userObject) {
                  return res.status(422).json({ message: "Invalid refresh token", authStatus: req.authStatus })
               }
               const user = await userObject.toJSON()
               const maxAge = TOKENS_CONFIG.APP_ACCESS_TOKEN_MAX_AGE
               const tokenData = {
                  user: user.utilisateur.ID_UTILISATEUR,
                  ID_PROFIL: PROFILS.admin,
               }
               res.status(RESPONSE_CODES.OK).json({
                  statusCode: RESPONSE_CODES.OK,
                  httpStatus: RESPONSE_STATUS.OK,
                  message: "Nouveau access token",
                  result: generateToken(tokenData, maxAge),
               })
            } catch (error) {
               console.log(error)
               res.status(RESPONSE_CODES.INTERNAL_SERVER_ERROR).json({
                  statusCode: RESPONSE_CODES.INTERNAL_SERVER_ERROR,
                  httpStatus: RESPONSE_STATUS.INTERNAL_SERVER_ERROR,
                  message: "Erreur interne du serveur, réessayer plus tard",
               })
            }
         },
      )
   } catch (error) {
      console.log(error)
      res.status(RESPONSE_CODES.INTERNAL_SERVER_ERROR).json({
         statusCode: RESPONSE_CODES.INTERNAL_SERVER_ERROR,
         httpStatus: RESPONSE_STATUS.INTERNAL_SERVER_ERROR,
         message: "Erreur interne du serveur, réessayer plus tard",
      })
   }
}

/**
 * Permet de recuperer les informations de l'utilisateur connecté
 * @date  14/02/2024
 * @param {express.Request} req
 * @param {express.Response} res
 * @author Jospin BA <jospin@mdiabox.bi>
 */

const findUserInfo = async (req, res) => {
   try {
      // Removed includes for Profil and Profil_roles
      const userObject = await Utilisateurs.findOne({
         where: { ID_UTILISATEUR: req.userId },
         attributes: ["ID_UTILISATEUR", "ID_PROFIL", "TELEPHONE", "EMAIL", "NOM", "PRENOM", "IS_ACTIF", "IMAGE"],
         // Order clause related to missing models removed
      })

      if (userObject) {
         const user = userObject.toJSON()

         // Simplified user object since profil/roles data is no longer fetched
         const { PASSWORD, ...other } = user
         res.status(RESPONSE_CODES.OK).json({
            statusCode: RESPONSE_CODES.OK,
            httpStatus: RESPONSE_STATUS.OK,
            message: "L'utilisateur est trouvé",
            result: other,
         })
      } else {
         res.status(RESPONSE_CODES.NOT_FOUND).json({
            statusCode: RESPONSE_CODES.NOT_FOUND,
            httpStatus: RESPONSE_STATUS.NOT_FOUND,
            message: "Utilisateur non trouvée",
         })
      }
   } catch (error) {
      console.log(error)
      res.status(RESPONSE_CODES.INTERNAL_SERVER_ERROR).json({
         statusCode: RESPONSE_CODES.INTERNAL_SERVER_ERROR,
         httpStatus: RESPONSE_STATUS.INTERNAL_SERVER_ERROR,
         message: "Erreur interne du serveur, réessayer plus tard",
      })
   }
}

/**
 * @param {string} numero le numéro de téléphone à envoyer le numéro
 * @returns {string} le code envoyer sur ce numero
 */
const sendConfirmationCode = (numero, email, __, baseUrl) => {
   // Placeholder for missing functions/constants
   const generateCode = () => "1234"
   const sendSMS = (num, msg) => console.log(`[SMS] Sending to ${num}: ${msg}`)
   const sendMail = (options) => console.log(`[MAIL] Sending to ${options.to}: ${options.subject}`)
   const LUMITEL_PHONE_NUMBER_STARTS = ["65", "66"]

   /**
    * Représente les deux chiffres qui commencent sur un numéro burundais
    * @type  {string}
    */
   const phoneStart = numero.substring(0, 2)

   // si c'est un numéro econet ou lumitel on génère un code aléatoire, sinon on ajoute le code 1234 par défault
   const code = generateCode(4)
   if ([...ECONET_PHONE_NUMBER_STARTS, ...LUMITEL_PHONE_NUMBER_STARTS].includes(phoneStart)) {
      sendSMS(numero, `${code} est votre code de confirmation sur Wasili`)
   }
   if (email) {
      sendMail(
         {
            to: email,
            subject: "Confirmation compte",
         },
         "confirm_email",
         { code, baseUrl },
      )
   }
   return code
}

/**
 * Permet de modifier le mot de passe
 * @param {express.Request} req
 * @param {express.Response} res
 * @author ELOGE<nirema.eloge@mediabox.bi>
 * @date 2201/2024
 */
const changePWD = async (req, res) => {
   try {
      const { newPwd, id } = req.body

      // --- Yup Validation Start ---
      try {
         await changePWDSchema.validate(req.body, { abortEarly: false })
      } catch (validationError) {
         const errors = formatYupErrors(validationError)
         if (errors.confirmPwd && errors.confirmPwd.includes("Deux mot de passe ne sont pas identiques")) {
            return res.status(RESPONSE_CODES.BADREQUEST).json({
               statusCode: RESPONSE_CODES.BADREQUEST,
               httpStatus: RESPONSE_STATUS.BADREQUEST,
               message: "Deux mot de passe ne sont pas identiques",
               result: errors,
            })
         }
         return res.status(RESPONSE_CODES.UNPROCESSABLE_ENTITY).json({
            statusCode: RESPONSE_CODES.UNPROCESSABLE_ENTITY,
            httpStatus: RESPONSE_STATUS.UNPROCESSABLE_ENTITY,
            message: "Probleme de validation des donnees",
            result: errors,
         })
      }
      // --- Yup Validation End ---

      const salt = await bcrypt.genSalt()
      const PASSWORD = await bcrypt.hash(newPwd, salt)
      await Utilisateurs.update(
         {
            PASSWORD,
         },
         {
            where: {
               ID_UTILISATEUR: id,
            },
         },
      )
      res.status(RESPONSE_CODES.CREATED).json({
         statusCode: RESPONSE_CODES.CREATED,
         httpStatus: RESPONSE_STATUS.CREATED,
         message: "Le mot de passe a été modifié avec succès",
      })
   } catch (error) {
      console.log(error)
      res.status(RESPONSE_CODES.INTERNAL_SERVER_ERROR).json({
         statusCode: RESPONSE_CODES.INTERNAL_SERVER_ERROR,
         httpStatus: RESPONSE_STATUS.INTERNAL_SERVER_ERROR,
         message: "Erreur interne du serveur, réessayer plus tard",
      })
   }
}

module.exports = {
   login,
   logout,
   getNewAccessToken,
   findUserInfo,
   sendConfirmationCode,
   changePWD,
}
