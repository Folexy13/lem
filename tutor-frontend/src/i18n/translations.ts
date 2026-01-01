export const translations = {
  en: {
    // Navigation
    'nav.home': 'Home',
    'nav.courses': 'Courses',
    'nav.myCourses': 'My Courses',
    'nav.dashboard': 'Dashboard',
    'nav.profile': 'Profile',
    'nav.logout': 'Logout',
    'nav.login': 'Login',
    'nav.register': 'Register',
    
    // Common
    'common.loading': 'Loading...',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.submit': 'Submit',
    'common.search': 'Search',
    'common.filter': 'Filter',
    'common.close': 'Close',
    
    // Profile
    'profile.title': 'My Profile',
    'profile.subtitle': 'Manage your account settings and preferences',
    'profile.basicInfo': 'Basic Information',
    'profile.firstName': 'First Name',
    'profile.lastName': 'Last Name',
    'profile.email': 'Email Address',
    'profile.phone': 'Phone Number',
    'profile.language': 'Language Preference',
    'profile.bio': 'Bio',
    'profile.notifications': 'Notification Preferences',
    'profile.emailNotifications': 'Email notifications',
    'profile.courseUpdates': 'Course updates and announcements',
    'profile.promotionalEmails': 'Promotional emails and offers',
    'profile.learningStats': 'Learning Statistics',
    'profile.coursesEnrolled': 'Courses Enrolled',
    'profile.coursesCompleted': 'Courses Completed',
    'profile.learningHours': 'Learning Hours',
    'profile.memberSince': 'Member since',
    'profile.changePassword': 'Change Password',
    'profile.deleteAccount': 'Delete Account',
    'profile.editProfile': 'Edit Profile',
    'profile.saveChanges': 'Save Changes',
    'profile.saving': 'Saving...',
    
    // Courses
    'courses.browse': 'Browse Courses',
    'courses.enrolled': 'Enrolled Courses',
    'courses.free': 'Free',
    'courses.paid': 'Paid',
    'courses.enroll': 'Enroll Now',
    'courses.continue': 'Continue Learning',
    'courses.completed': 'Completed',
    'courses.inProgress': 'In Progress',
    
    // Dashboard
    'dashboard.welcome': 'Welcome back',
    'dashboard.overview': 'Overview',
    'dashboard.recentActivity': 'Recent Activity',
    'dashboard.progress': 'Your Progress',
  },
  fr: {
    // Navigation
    'nav.home': 'Accueil',
    'nav.courses': 'Cours',
    'nav.myCourses': 'Mes Cours',
    'nav.dashboard': 'Tableau de bord',
    'nav.profile': 'Profil',
    'nav.logout': 'Déconnexion',
    'nav.login': 'Connexion',
    'nav.register': 'S\'inscrire',
    
    // Common
    'common.loading': 'Chargement...',
    'common.save': 'Enregistrer',
    'common.cancel': 'Annuler',
    'common.delete': 'Supprimer',
    'common.edit': 'Modifier',
    'common.submit': 'Soumettre',
    'common.search': 'Rechercher',
    'common.filter': 'Filtrer',
    'common.close': 'Fermer',
    
    // Profile
    'profile.title': 'Mon Profil',
    'profile.subtitle': 'Gérez vos paramètres de compte et préférences',
    'profile.basicInfo': 'Informations de base',
    'profile.firstName': 'Prénom',
    'profile.lastName': 'Nom',
    'profile.email': 'Adresse e-mail',
    'profile.phone': 'Numéro de téléphone',
    'profile.language': 'Préférence de langue',
    'profile.bio': 'Biographie',
    'profile.notifications': 'Préférences de notification',
    'profile.emailNotifications': 'Notifications par e-mail',
    'profile.courseUpdates': 'Mises à jour et annonces de cours',
    'profile.promotionalEmails': 'E-mails promotionnels et offres',
    'profile.learningStats': 'Statistiques d\'apprentissage',
    'profile.coursesEnrolled': 'Cours inscrits',
    'profile.coursesCompleted': 'Cours terminés',
    'profile.learningHours': 'Heures d\'apprentissage',
    'profile.memberSince': 'Membre depuis',
    'profile.changePassword': 'Changer le mot de passe',
    'profile.deleteAccount': 'Supprimer le compte',
    'profile.editProfile': 'Modifier le profil',
    'profile.saveChanges': 'Enregistrer les modifications',
    'profile.saving': 'Enregistrement...',
    
    // Courses
    'courses.browse': 'Parcourir les cours',
    'courses.enrolled': 'Cours inscrits',
    'courses.free': 'Gratuit',
    'courses.paid': 'Payant',
    'courses.enroll': 'S\'inscrire maintenant',
    'courses.continue': 'Continuer l\'apprentissage',
    'courses.completed': 'Terminé',
    'courses.inProgress': 'En cours',
    
    // Dashboard
    'dashboard.welcome': 'Bon retour',
    'dashboard.overview': 'Aperçu',
    'dashboard.recentActivity': 'Activité récente',
    'dashboard.progress': 'Votre progression',
  }
}

export type TranslationKey = keyof typeof translations.en
export type Language = keyof typeof translations