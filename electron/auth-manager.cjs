const crypto = require('crypto');
const ElectronStore = require('electron-store');

/**
 * ARCHWAY SARL - Authentication System
 * Système d'authentification pour KoboCollect Photo Downloader
 */

// Initialiser le store pour les utilisateurs
const authStore = new ElectronStore({
  name: 'auth-data',
  encryptionKey: 'archway-sarl-2025-auth-encryption'
});

// Utilisateur par défaut
const DEFAULT_USER = {
  username: 'Custum',
  passwordHash: hashPassword('kobocom'),
  role: 'admin',
  createdAt: new Date().toISOString()
};

/**
 * Hash un mot de passe avec SHA-256
 */
function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

/**
 * Initialise l'utilisateur par défaut si nécessaire
 */
function initializeDefaultUser() {
  const users = authStore.get('users', {});
  
  // Si aucun utilisateur n'existe, créer l'utilisateur par défaut
  if (Object.keys(users).length === 0) {
    users[DEFAULT_USER.username] = DEFAULT_USER;
    authStore.set('users', users);
    console.log('Utilisateur par défaut créé:', DEFAULT_USER.username);
  }
  
  return users;
}

/**
 * Authentifie un utilisateur
 */
function authenticateUser(username, password) {
  const users = authStore.get('users', {});
  const user = users[username];
  
  if (!user) {
    return {
      success: false,
      message: 'Nom d\'utilisateur incorrect'
    };
  }
  
  const passwordHash = hashPassword(password);
  
  if (user.passwordHash !== passwordHash) {
    return {
      success: false,
      message: 'Mot de passe incorrect'
    };
  }
  
  // Mettre à jour la dernière connexion
  user.lastLogin = new Date().toISOString();
  users[username] = user;
  authStore.set('users', users);
  
  // Créer une session
  const sessionToken = crypto.randomBytes(32).toString('hex');
  authStore.set('currentSession', {
    username: username,
    token: sessionToken,
    loginTime: new Date().toISOString()
  });
  
  return {
    success: true,
    user: {
      username: user.username,
      role: user.role,
      lastLogin: user.lastLogin
    },
    sessionToken: sessionToken
  };
}

/**
 * Vérifie si une session est active
 */
function isSessionActive() {
  const session = authStore.get('currentSession');
  
  if (!session) {
    return false;
  }
  
  // Vérifier que la session n'a pas expiré (24 heures)
  const loginTime = new Date(session.loginTime);
  const now = new Date();
  const hoursSinceLogin = (now - loginTime) / (1000 * 60 * 60);
  
  if (hoursSinceLogin > 24) {
    // Session expirée
    authStore.delete('currentSession');
    return false;
  }
  
  return true;
}

/**
 * Récupère l'utilisateur de la session active
 */
function getCurrentUser() {
  const session = authStore.get('currentSession');
  
  if (!session) {
    return null;
  }
  
  const users = authStore.get('users', {});
  const user = users[session.username];
  
  if (!user) {
    return null;
  }
  
  return {
    username: user.username,
    role: user.role,
    lastLogin: user.lastLogin
  };
}

/**
 * Déconnecte l'utilisateur
 */
function logout() {
  authStore.delete('currentSession');
  return { success: true };
}

/**
 * Change le mot de passe d'un utilisateur
 */
function changePassword(username, oldPassword, newPassword) {
  const users = authStore.get('users', {});
  const user = users[username];
  
  if (!user) {
    return {
      success: false,
      message: 'Utilisateur non trouvé'
    };
  }
  
  const oldPasswordHash = hashPassword(oldPassword);
  
  if (user.passwordHash !== oldPasswordHash) {
    return {
      success: false,
      message: 'Ancien mot de passe incorrect'
    };
  }
  
  // Mettre à jour le mot de passe
  user.passwordHash = hashPassword(newPassword);
  user.passwordChangedAt = new Date().toISOString();
  users[username] = user;
  authStore.set('users', users);
  
  return {
    success: true,
    message: 'Mot de passe changé avec succès'
  };
}

/**
 * Crée un nouveau utilisateur (admin uniquement)
 */
function createUser(username, password, role = 'user') {
  const users = authStore.get('users', {});
  
  if (users[username]) {
    return {
      success: false,
      message: 'Cet utilisateur existe déjà'
    };
  }
  
  users[username] = {
    username: username,
    passwordHash: hashPassword(password),
    role: role,
    createdAt: new Date().toISOString()
  };
  
  authStore.set('users', users);
  
  return {
    success: true,
    message: 'Utilisateur créé avec succès'
  };
}

/**
 * Liste tous les utilisateurs (admin uniquement)
 */
function listUsers() {
  const users = authStore.get('users', {});
  
  return Object.values(users).map(user => ({
    username: user.username,
    role: user.role,
    createdAt: user.createdAt,
    lastLogin: user.lastLogin
  }));
}

/**
 * Supprime un utilisateur (admin uniquement, ne peut pas supprimer Custum)
 */
function deleteUser(username) {
  if (username === 'Custum') {
    return {
      success: false,
      message: 'Impossible de supprimer l\'utilisateur par défaut'
    };
  }
  
  const users = authStore.get('users', {});
  
  if (!users[username]) {
    return {
      success: false,
      message: 'Utilisateur non trouvé'
    };
  }
  
  delete users[username];
  authStore.set('users', users);
  
  return {
    success: true,
    message: 'Utilisateur supprimé avec succès'
  };
}

// Initialiser l'utilisateur par défaut au démarrage
initializeDefaultUser();

module.exports = {
  authenticateUser,
  isSessionActive,
  getCurrentUser,
  logout,
  changePassword,
  createUser,
  listUsers,
  deleteUser
};
