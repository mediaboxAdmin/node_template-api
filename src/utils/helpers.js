/**
 * Helper function to format yup validation errors
 * to match the original controller's error structure ({ field: ["message"] }).
 * @param {yup.ValidationError} validationError
 * @returns {object}
 */
const formatYupErrors = (validationError) => {
   if (!validationError.inner || validationError.inner.length === 0) {
      // Handle non-schema errors or single errors
      return { main: [validationError.message] }
   }
   return validationError.inner.reduce((acc, current) => {
      // Ensure the path exists and is an array
      const path = current.path || "main"
      acc[path] = acc[path] || []
      acc[path].push(current.message)
      return acc
   }, {})
}

module.exports = {
   formatYupErrors,
}
