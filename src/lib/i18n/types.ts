 // Supported languages
export type Language = 'en' | 'de' | 'fr' | 'es' | 'it';

export interface LanguageConfig {
  code: Language;
  name: string;
  nativeName: string;
}

export const SUPPORTED_LANGUAGES: LanguageConfig[] = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'de', name: 'German', nativeName: 'Deutsch' },
  { code: 'fr', name: 'French', nativeName: 'Français' },
  { code: 'es', name: 'Spanish', nativeName: 'Español' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano' },
];

// Translation schema
export interface Translations {
  // Common
  common: {
    cancel: string;
    confirm: string;
    save: string;
    close: string;
    gotIt: string;
    loading: string;
    error: string;
    success: string;
    yes: string;
    no: string;
    back: string;
    next: string;
    submit: string;
    edit: string;
    delete: string;
    add: string;
    remove: string;
    clear: string;
    search: string;
    comingSoon: string;
  };

  // Header
  header: {
    newGame: string;
    about: string;
    keeperPro: string;
    proSettings: string;
    gameHistory: string;
    manageLicense: string;
    addAsApp: string;
  };

  // Player Setup
  playerSetup: {
    title: string;
    addPlayer: string;
    playerName: string;
    enterName: string;
    startGame: string;
    minPlayers: string;
    maxPlayers: string;
    turnOrder: string;
    goesFirst: string;
    dragToReorder: string;
    savedPlayers: string;
    tileSet: string;
    tileSetHint: string;
    spanishDigraphNote: string;
  };

  // Game Controls
  gameControls: {
    turn: string;
    passTurn: string;
    undoLast: string;
    endGame: string;
    submitWord: string;
    clearTiles: string;
    timerPaused: string;
    resume: string;
    pause: string;
    scoreboard: string;
    rank: string;
    player: string;
    score: string;
    proPromo: string; // {price} is filled in with the visitor's local price
    proPromoSubtitle: string;
    boardTab: string;
    scoresTab: string;
  };

  // Board & Letter Picker
  board: {
    placeWord: string;
    horizontal: string;
    vertical: string;
    letters: string;
    blankTile: string;
    chooseBlankLetter: string;
    blankTileInfo: string;
    placeWordButton: string;
    fixConflicts: string;
    invalidPlacement: string;
    letterConflict: string;
    mustCoverCenter: string;
    mustConnectToTiles: string;
    alreadyOnBoard: string;
    newTile: string;
  };

  // Score View
  scoreView: {
    words: string;
    totalScore: string;
    currentPlayer: string;
    noWordsYet: string;
  };

  // New Game Modal
  newGameModal: {
    title: string;
    restartSamePlayers: string;
    newPlayers: string;
    keepScoresReset: string;
    startFresh: string;
  };

  // End Game Modal
  endGameModal: {
    title: string;
    saveToHistory: string;
    dontSave: string;
    saving: string;
  };

  // Pro Modal
  proModal: {
    title: string;
    subtitle: string;
    oneTimeFee: string;
    features: {
      dictionary: string;
      dictionaryDesc: string;
      gameHistory: string;
      gameHistoryDesc: string;
      wordHelper: string;
      wordHelperDesc: string;
      wordLookup: string;
      wordLookupDesc: string;
      multiLingual: string;
      multiLingualDesc: string;
      turnTimer: string;
      turnTimerDesc: string;
    };
    buyNow: string;
    activateLicense: string;
    enterLicenseKey: string;
    licenseKeyPlaceholder: string;
    activate: string;
    activating: string;
    invalidLicense: string;
    proActive: string;
    proActiveDesc: string;
    featuresIncluded: string;
    lostKey: string;
    resendKey: string;
    resendKeyDesc: string;
    resendKeyInfo: string;
    sendKey: string;
  };

  // Pro Settings
  proSettings: {
    title: string;
    wordChecker: string;
    wordCheckerDesc: string;
    turnTimer: string;
    turnTimerDesc: string;
    minutes: string;
    languages: string;
    languagesDesc: string;
    savedPlayers: string;
    savedPlayersDesc: string;
    addPlayerName: string;
    noSavedPlayers: string;
  };

  // Game History
  gameHistory: {
    title: string;
    noGames: string;
    winner: string;
    duration: string;
    turns: string;
    players: string;
    viewBoard: string;
  };

  // Info Modal
  infoModal: {
    title: string;
    aboutTab: string;
    faqTab: string;
    aboutDescription: string;
    features: {
      trackScores: string;
      calculateScores: string;
      keepHistory: string;
      visualizeTiles: string;
    };
    boardSquares: string;
    tripleWord: string;
    doubleWord: string;
    tripleLetter: string;
    doubleLetter: string;
    blankTile: string;
    trademark: string;
    faq: {
      refundQ: string;
      refundA: string;
      licenseQ: string;
      licenseA: string;
      dataQ: string;
      dataA: string;
      devicesQ: string;
      devicesA: string;
      mobileAppQ: string;
      mobileAppA: string;
      whyKQ: string;
      whyKA: string;
      bugQ: string;
      bugA: string;
    };
  };

  // Install Prompt
  installPrompt: {
    title: string;
    description: string;
    iosSafari: string;
    iosSteps: string[];
    androidChrome: string;
    androidSteps: string[];
    browserSteps: string[];
  };

  // Footer
  footer: {
    madeBy: string;
    funnyPhrases: string[];
  };

  // Bingo Celebration
  bingo: {
    title: string;
    subtitle: string;
    bonusPoints: string;
    letsGo: string;
  };

  // Email (for server-side)
  email: {
    subject: string;
    thankYou: string;
    licenseReady: string;
    yourLicenseKey: string;
    howToActivate: string;
    activateSteps: string[];
    proFeaturesIncluded: string;
    keepEmailSafe: string;
    questions: string;
  };

  // Mobile app only
  app: {
    unlockPro: string;
    restorePurchases: string;
    restoring: string;
    purchasePending: string;
    noPurchaseToRestore: string;
    purchaseFailed: string;
    purchaseReceivedSyncFailed: string;
    purchasedAppStore: string;
    purchasedPlayStore: string;
    haveLicenseKey: string;
    proBanner: string;
    licenseKeyLabel: string;
    copyKey: string;
    copied: string;
    mobileAppA: string;
    dataA: string;
    privacyPolicy: string;
    support: string;
    offline: string;
    menu: string;
    language: string;
    aboutApp: string;
    gameSettings: string;
    gameSettingsDesc: string;
    nextTurn: string;
    theme: string;
    colourThemes: string;
    summaryOffer: string;
    summaryHint: string;
    summaryEmail: string;
    summarySend: string;
    summarySending: string;
    summarySent: string;
    summaryInvalid: string;
    summaryFailed: string;
    summarySubject: string;
    summaryScores: string;
    summaryBoard: string;
    summaryWords: string;
    summaryWhy: string;
    rematch: string;
    editWord: string;
    wordScore: string;
    deleteConfirm: string;
    deleteBlocked: string;
    editShared: string;
    editEdge: string;
    editDisconnected: string;
    shareImage: string;
    shareStory: string;
    shareGrid: string;
    share: string;
    shareSaving: string;
    shareFailed: string;
    shareWins: string;
    shareTie: string;
    themeDesc: string;
    themeClassic: string;
    themeForest: string;
    themeBerry: string;
    themeSlate: string;
  };
}
