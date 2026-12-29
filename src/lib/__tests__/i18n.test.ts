import { describe, it, expect } from 'vitest';
import { SUPPORTED_LANGUAGES, getTranslations } from '../i18n';

describe('app i18n section', () => {
  const enApp = getTranslations('en').app;
  const keys = Object.keys(enApp ?? {});

  it('has exactly the expected keys in en', () => {
    expect(Object.keys(enApp ?? {}).sort()).toEqual(
      [
        'copied', 'copyKey', 'dataA', 'haveLicenseKey', 'licenseKeyLabel', 'mobileAppA',
        'noPurchaseToRestore', 'offline', 'privacyPolicy', 'proBanner',
        'purchaseFailed', 'purchasePending', 'purchaseReceivedSyncFailed', 'purchasedAppStore',
        'purchasedPlayStore', 'restorePurchases', 'restoring', 'support',
        'unlockPro',
        'aboutApp', 'colourThemes', 'gameSettings', 'gameSettingsDesc', 'language', 'menu', 'nextTurn',
        'summaryOffer', 'summaryHint', 'summaryEmail', 'summarySend', 'summarySending', 'summarySent', 'summaryInvalid', 'summaryFailed', 'summarySubject', 'summaryScores', 'summaryBoard', 'summaryWords', 'summaryWhy',
        'rematch', 'editWord', 'wordScore', 'deleteConfirm', 'deleteBlocked', 'editShared', 'editEdge', 'editDisconnected', 'shareImage', 'shareStory', 'shareGrid', 'share', 'shareSaving', 'shareFailed', 'shareWins', 'shareTie',
        'theme', 'themeBerry', 'themeClassic', 'themeDesc', 'themeForest', 'themeSlate',
      ].sort(),
    );
  });

  for (const { code } of SUPPORTED_LANGUAGES) {
    it(`${code}: every en.app key is a non-empty string without $ or €`, () => {
      const app = getTranslations(code).app as Record<string, string>;
      expect(app).toBeDefined();
      for (const key of keys) {
        const v = app[key];
        expect(typeof v, `${code}.app.${key}`).toBe('string');
        expect(v.trim().length, `${code}.app.${key}`).toBeGreaterThan(0);
        expect(v, `${code}.app.${key}`).not.toMatch(/[$€]/);
        expect(v, `${code}.app.${key}`).not.toMatch(/stripe|checkout/i);
      }
    });
  }
});
