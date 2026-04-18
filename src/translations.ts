export type LanguageCode = 'ff-adlm' | 'fr' | 'en';

export interface UIStrings {
  appName: string;
  newProject: string;
  recentProjects: string;
  settings: string;
  logout: string;
  loginWithGoogle: string;
  heroTitle: string;
  heroSubtitle: string;
  inputPlaceholder: string;
  generating: string;
  preview: string;
  code: string;
  share: string;
  deploy: string;
  download: string;
  deleteConfirm: string;
  rename: string;
  advanced: string;
  language: string;
  beta: string;
  chatWelcome: string;
  chatSubtitle: string;
  chatPlaceholder: string;
  aiDisclaimer: string;
  suggestionDashboard: string;
  suggestionDashboardPrompt: string;
  suggestionLearning: string;
  suggestionLearningPrompt: string;
  suggestionBusiness: string;
  suggestionBusinessPrompt: string;
  copy: string;
  copied: string;
  output: string;
}

export const TRANSLATIONS: Record<LanguageCode, UIStrings> = {
  'ff-adlm': {
    appName: "𞤘𞤀𞤐𞤁𞤌",
    newProject: "𞤆𞤮𞤪𞤮𞤶𞤫 𞤳𞤫𞤧𞤮",
    recentProjects: "𞤆𞤮𞤪𞤮𞤶𞤫𞥅𞤶𞤭 𞤩𞤫𞤲𞥆𞤵𞤯𞤭",
    settings: "𞤚𞤫𞤩𞥆𞤫",
    logout: "𞤒𞤢𞤤𞤼𞤵𞤯𞤮",
    loginWithGoogle: "𞤔𞤮𞤳𞥆𞤵 𞤫 𞤘𞤵𞥅𞤺𞤮𞤤",
    heroTitle: "𞤃𞤢𞤸𞤵 𞤢𞤨𞥆𞤧 𞤫 𞤘𞤢𞤲𞤣𞤮.",
    heroSubtitle: "𞤃𞤢𞤸𞤮𞥅𞤱𞤮 𞤢𞤨𞥆𞤧 𞤶𞤢𞤥𞤢𞥄𞤲𞤵 𞤲𞤺𞤢𞤥 𞤀𞤬𞤪𞤭𞤳𞤢. 𞤖𞤢𞥄𞤤𞤵 𞤳𞤮 𞤲𞤮𞤼𞥆𞤢𞥄 𞤫 𞤯𞤫𞤲𞤯𞤢𞤤 𞤥𞤢𞥄𞤯𞤢 𞤲𞤫𞤲𞤫 𞤲𞤮𞤼𞥆𞤢𞥄 𞤯𞤵𞤥 𞤲𞤢𞤼𞤢 𞤫 𞤶𞤵𞥅𞤯𞤫.",
    inputPlaceholder: "𞤖𞤢𞥄𞤤𞤵 𞤢𞤨𞥆 𞤥𞤢𞥄𞤯𞤢 𞤫 𞤆𞤵𞤤𞤢𞥄𞤪...",
    generating: "𞤘𞤢𞤲𞤣𞤮 𞤲𞤮 𞤥𞤢𞤸𞤢...",
    preview: "𞤖𞤮𞤤𞥆𞤭𞤪𞤣𞤫",
    code: "𞤑𞤮𞥅𞤣",
    share: "𞤖𞤮𞥅𞤪𞤫",
    deploy: "𞤖𞤵𞥅𞤼𞤮𞤪",
    download: "𞤔𞤫𞤩𞥆𞤵",
    deleteConfirm: "𞤀𞤯𞤢 𞤤𞤢𞥄𞤩𞤭 𞤢 𞤲𞤮𞤼𞥆𞤭𞥅 𞤥𞤮𞤥𞤼𞤵𞤣𞤫 𞤯𞤵𞤥?",
    rename: "𞤏𞤢𞤼𞥆𞤵 𞤭𞤲𞤣𞤫",
    advanced: "𞤒𞤫𞥅𞤧𞤮",
    language: "𞤆𞤓𞤂𞤀𞥄𞤈 (𞤀𞤁𞤂𞤀𞤃)",
    beta: "𞤘𞤀𞤐𞤁𞤌 𞤄𞤉𞤚𞤀 𞤃𞤌 𞤒𞤋𞤃𞤇𞤉",
    chatWelcome: "𞤑𞤮 𞤸𞤮𞤲𞤯𞤵𞤥 𞤥𞤢𞤸𞤮𞤼𞤢𞥄 𞤸𞤢𞤲𞤣𞤫?",
    chatSubtitle: "𞤖𞤢𞥄𞤤𞤵 𞤳𞤮 𞤲𞤮𞤼𞥆𞤢𞥄 𞤫 {language}. 𞤘𞤢𞤲𞤣𞤮 𞤲𞤮𞤼𞥆𞤢𞥄 𞤯𞤵𞤥.",
    chatPlaceholder: "𞤖𞤢𞥄𞤤𞤵 𞤢𞤨𞥆 𞤥𞤢𞥄𞤯𞤢 𞤫 {language}...",
    aiDisclaimer: "𞤘𞤢𞤲𞤣𞤮 𞤲𞤮 𞤥𞤢𞤱𞤲𞤭 𞤱𞤮𞤶𞥆𞤫. 𞤐𞤣𞤢𞥄𞤪 𞤳𞤮 𞤸𞤢𞥄𞤲𞤭.",
    suggestionDashboard: "𞤚𞤢𞤩𞤤𞤮",
    suggestionDashboardPrompt: "𞤃𞤢𞤸𞤵 𞤼𞤢𞤩𞤤𞤮 𞤶𞤢𞤥𞤢𞥄𞤲𞤵 𞤲𞤺𞤢𞤥 𞤢𞤲𞤢𞤤𞤭𞤧.",
    suggestionLearning: "𞤔𞤢𞤲𞤺𞤵𞤺𞤮",
    suggestionLearningPrompt: "𞤃𞤢𞤸𞤵 𞤢𞤨𞥆 𞤶𞤢𞤲𞤺𞤵𞤺𞤮 𞤯𞤫𞤲𞤯𞤫 𞤳𞤫𞤧𞤫.",
    suggestionBusiness: "𞤐𞤶𞤫𞥅𞤴𞤺𞤵",
    suggestionBusinessPrompt: "𞤃𞤢𞤸𞤵 𞤶𞤢𞥄𞤪𞤮𞥅𞤪𞤫 𞤱𞤫𞤦 𞤲𞤶𞤫𞥅𞤴𞤺𞤵 𞤸𞤢𞤲𞥆𞤣𞤫𞥅𞤪𞤭, 𞤺𞤮𞤤𞥆𞤮𞤼𞤮𞥅𞤲𞤣𞤫 𞤲𞤮 𞤬𞤫𞥅𞤱𞤭 𞤫 𞤥𞤢𞤧𞤭𞤽𞤢𞥄𞤶𞤭 𞤳𞤢𞤤𞤢 (𞤬𞤵𞤤𞥆𞤴 𞤪𞤫𞤧𞤨𞤮𞤲𞤧𞤭𞤾𞤫). 𞤋𞤲𞤢 𞤶𞤮𞤺𞤭𞥅 𞤦𞤢𞤪𞥆𞤫 𞤲𞤢𞤱𞤭𞤺𞤢𞤼𞤭𞤮𞤲 𞤶𞤮𞤺𞤭𞤼𞤭𞥅𞤲𞤣𞤫 (𞤧𞤼𞤭𞤳𞥆𞤴 𞤲𞤢𞤱𞤭𞤺𞤢𞤼𞤭𞤮𞤲 𞤦𞤢𞤪), 𞤫 𞤬𞤫𞤣𞥆𞤫 𞤢𞤣𞤢𞤲𞥆𞤣𞤫 (𞤸𞤫𞤪𞤮 𞤧𞤫𞤳𞤼𞤭𞤮𞤲) 𞤥𞤢𞤱𞤲𞤵𞤲𞤣𞤫 𞤱𞤢𞤤𞥆𞤭𞤼𞤮𞥅𞤪𞤫 𞤫 𞤲𞤶𞤫𞥅𞤴𞤺𞤵, 𞤳𞤢𞤣𞤭 𞤫 𞤢𞤤𞥆𞤵𞤱𞤢𞤤 𞤨𞤭𞥅𞤤𞥆𞤫 (𞤨𞤪𞤮𞤣𞤵𞤳𞤼 𞤺𞤪𞤭𞤣) 𞤦𞤢𞤴𞤤𞤮𞤼𞤮𞥅𞤲𞤺𞤢𞤤 (𞤣𞤴𞤲𞤢𞤥𞤭𞤳).",
    copy: "𞤐𞤢𞤼𞤵",
    copied: "𞤐𞤢𞤼𞤢𞥄𞤥𞤢",
    output: "𞤒𞤢𞤤𞤼𞤵𞤣𞤫"
  },
  fr: {
    appName: "GANDO",
    newProject: "Nouveau Projet",
    recentProjects: "Projets Récents",
    settings: "Paramètres",
    logout: "Déconnexion",
    loginWithGoogle: "Continuer avec Google",
    heroTitle: "Créez des apps avec GANDO.",
    heroSubtitle: "Le constructeur d'applications moderne pour l'Afrique. Décrivez votre vision dans votre langue maternelle et voyez-la prendre vie.",
    inputPlaceholder: "Décrivez votre application en Français...",
    generating: "GANDO construit...",
    preview: "Aperçu",
    code: "Code",
    share: "Partager",
    deploy: "Déployer",
    download: "Télécharger",
    deleteConfirm: "Êtes-vous sûr de vouloir supprimer ce projet ?",
    rename: "Renommer",
    advanced: "Avancé",
    language: "FRANÇAIS",
    beta: "Bêta Publique",
    chatWelcome: "Que vas-tu construire aujourd'hui ?",
    chatSubtitle: "Décrivez votre vision en {language}. GANDO s'occupe du reste.",
    chatPlaceholder: "Décrivez votre application en {language}...",
    aiDisclaimer: "GANDO peut faire des erreurs. Vérifiez les informations importantes.",
    suggestionDashboard: "Tableau de bord",
    suggestionDashboardPrompt: "Créez un tableau de bord analytique moderne avec des graphiques.",
    suggestionLearning: "Apprentissage",
    suggestionLearningPrompt: "Créez une application éducative pour apprendre de nouvelles langues.",
    suggestionBusiness: "Entreprise",
    suggestionBusinessPrompt: "Créez une page de destination professionnelle pour votre entreprise.",
    copy: "Copier",
    copied: "Copié",
    output: "Sortie"
  },
  en: {
    appName: "GANDO",
    newProject: "New Project",
    recentProjects: "Recent Projects",
    settings: "Settings",
    logout: "Logout",
    loginWithGoogle: "Continue with Google",
    heroTitle: "Build apps with GANDO.",
    heroSubtitle: "The modern app builder for Africa. Describe your vision in your native tongue and watch it come to life.",
    inputPlaceholder: "Describe your app in English...",
    generating: "GANDO is building...",
    preview: "Preview",
    code: "Code",
    share: "Share",
    deploy: "Deploy",
    download: "Download",
    deleteConfirm: "Are you sure you want to delete this project?",
    rename: "Rename",
    advanced: "Advanced",
    language: "ENGLISH",
    beta: "Public Beta",
    chatWelcome: "What will you build today?",
    chatSubtitle: "Describe your vision in {language}. GANDO handles the rest.",
    chatPlaceholder: "Describe your app in {language}...",
    aiDisclaimer: "GANDO can make mistakes. Check important info.",
    suggestionDashboard: "Dashboard",
    suggestionDashboardPrompt: "Build a modern analytics dashboard with charts.",
    suggestionLearning: "Learning",
    suggestionLearningPrompt: "Create an educational app for learning new languages.",
    suggestionBusiness: "Business",
    suggestionBusinessPrompt: "Make a professional business landing page.",
    copy: "Copy",
    copied: "Copied",
    output: "Output"
  }
};
