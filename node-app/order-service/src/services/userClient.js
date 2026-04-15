const axios = require('axios');

const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://localhost:3001';

/**
 * Verify that a user exists by calling the User Service.
 * @param {string} userId - The user ID to verify
 * @returns {Object|null} - User data if found, null otherwise
 */
const verifyUser = async (userId) => {
  try {
    const response = await axios.get(`${USER_SERVICE_URL}/api/users/${userId}`, {
      timeout: 5000,
    });
    return response.data.data;
  } catch (error) {
    if (error.response && error.response.status === 404) {
      return null;
    }
    throw new Error(`User service unavailable: ${error.message}`);
  }
};

module.exports = { verifyUser };
