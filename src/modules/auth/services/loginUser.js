const Utilisateurs = require("../../administration/models/Utilisateurs")
const bcrypt = require("bcrypt")
const UtilisateurToken = require("../../administration/models/Utilisateurs_tokens")

const loginUser = async (email, password, deviceInfo) => {
   try {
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
            const userInfo = {
               ...other,
               token,
               REFRESH_TOKEN: refreshToken,
            }
            return { succes: true, user: userInfo }
         } else {
            return { succes: false }
         }
      } else {
         return { succes: false }
      }
   } catch (error) {
      throw error
   }
}
module.exports = loginUser
