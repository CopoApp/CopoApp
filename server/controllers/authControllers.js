const User = require("../models/User");

// Returns the user the session cookie points at, or null.
// A cookie can outlive its user (account removed, database reseeded on
// deploy). Such a stale cookie is cleared here; otherwise /me reports
// "logged out" while login and register refuse with "Session in progress",
// and the only way out is clearing cookies by hand.
const getSessionUser = async (req) => {
  const { userId } = req.session ?? {};
  if (!userId) return null;

  const user = await User.find(userId);
  if (!user) req.session = null;
  return user;
};

exports.registerUser = async (req, res) => {
  // User needs to be logged out before making a new account
  if (await getSessionUser(req)) {
    return res.status(400).send({
      message:
        "Session in progress. User must log out before registering for a new account",
    });
  }

  // Request needs a body
  if (!req.body) {
    return res
      .status(400)
      .send({ message: "Email, username, and password required" });
  }

  // Body needs an email, username, and password
  const { email, username, password } = req.body;
  if (!email || !username || !password) {
    return res
      .status(400)
      .send({ message: "Email, username, and password required" });
  }

  // Try to create user
  try {
    const user = await User.create(email, username, password);
    // Add the user id to the cookie and send the user data back.
    // (Assign a new object: req.session may have been cleared above.)
    req.session = { userId: user.id };
    res.send(user);
  } catch (error) {
    // Handles user submitting a username or email that already exists
    if (error.code === "23505") {
      res.status(409).send({
        message:
          "Unique Constraint Violation: Username and email must be unique",
      });
    } else {
      // Anything else is a server problem, not a bad request; a 400 here
      // was shown to users as "there is an ongoing session"
      console.error(error);
      res.status(500).send({ message: "Failed to create account." });
    }
  }
};

exports.loginUser = async (req, res) => {
  // User needs to be logged out before logging in with another account
  if (await getSessionUser(req)) {
    return res.status(400).send({
      message: "Session in progress. User must log out before logging in",
    });
  }

  // Request needs a body
  if (!req.body) {
    return res.status(400).send({ message: "Username and password required" });
  }

  // Body needs a username and password
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).send({ message: "Username and password required" });
  }

  // Email must be valid
  const user = await User.findByEmail(email);
  if (!user) {
    return res.status(404).send({ message: "User not found." });
  }

  // Password must match
  const isPasswordValid = await user.isValidPassword(password);
  if (!isPasswordValid) {
    return res.status(401).send({ message: "Invalid credentials." });
  }

  // Add the user id to the cookie and send the user data back
  // (Assign a new object: req.session may have been cleared above.)
  req.session = { userId: user.id };
  res.send(user);
};

exports.showMe = async (req, res) => {
  // No cookie, or a cookie for a user that no longer exists (cleared by
  // getSessionUser) => not authenticated.
  const user = await getSessionUser(req);
  if (!user) {
    return res.status(401).send({ message: "User must be authenticated." });
  }

  // cookie with an id => here's your user info!
  res.send(user);
};

exports.logoutUser = (req, res) => {
  req.session = null; // "erase" the cookie
  // Sends status 200 (OK) to let client know logout was sucessful
  res.status(200).send({ message: "User logged out." });
};
