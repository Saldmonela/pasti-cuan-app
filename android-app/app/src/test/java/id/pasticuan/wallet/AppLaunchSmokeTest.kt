package id.pasticuan.wallet

import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasScrollAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.performSemanticsAction
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "w412dp-h915dp-xxhdpi")
class AppLaunchSmokeTest {

    @get:Rule
    val composeRule = createAndroidComposeRule<MainActivity>()

    private fun masukKeModePrototypeJikaDiLayarMasuk() {
        composeRule.waitForIdle()
        val diMasuk = runCatching {
            composeRule.onNodeWithText("Masuk dengan Google").assertIsDisplayed()
            true
        }.getOrDefault(false)
        if (diMasuk) {
            composeRule.onNodeWithText("Buka mode prototype lokal (data contoh)").performClick()
        }
        composeRule.waitUntil(timeoutMillis = 15_000) {
            composeRule.onAllNodesWithText("Pool").fetchSemanticsNodes().isNotEmpty()
        }
        composeRule.mainClock.advanceTimeBy(300)
        composeRule.waitForIdle()
    }

    /**
     * Lembar "Yang baru" (US-15) muncul sekali per perangkat. SharedPreferences terbawa antar-tes di kelas ini,
     * jadi tutup hanya bila sedang tampil.
     */
    private fun tutupYangBaruJikaAda() {
        if (composeRule.onAllNodesWithText("Mengerti").fetchSemanticsNodes().isNotEmpty()) klikDiLembar("Mengerti")
    }

    /** Sentuhan Robolectric tidak sampai ke jendela ModalBottomSheet; pakai aksi klik semantik. */
    private fun klikDiLembar(teks: String) {
        composeRule.onNodeWithText(teks).performSemanticsAction(SemanticsActions.OnClick)
        composeRule.waitForIdle()
        composeRule.mainClock.advanceTimeBy(500)
        composeRule.waitForIdle()
    }

    @Test
    fun mainActivityFullGlassNavigationAndTogglesWorkCleanly() {
        masukKeModePrototypeJikaDiLayarMasuk()
        tutupYangBaruJikaAda()

        // 1. Sub-layar Setor & Tarik (FloatingSubScreenLayout + FloatingBackButton)
        composeRule.onNodeWithText("Setor").performScrollTo().performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithContentDescription("Kembali").performClick()
        composeRule.waitForIdle()

        composeRule.onNodeWithText("Tarik").performScrollTo().performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithContentDescription("Kembali").performClick()
        composeRule.waitForIdle()

        // 2. Buka ModalBottomSheet via SimulasiProtoPill (ApplyLiquidSheetWindowBlur) lalu tutup
        composeRule.onNodeWithText("Prototype · Salman (Investor)").performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithText("Pilih akun simulasi").assertIsDisplayed()
        composeRule.runOnUiThread {
            composeRule.activity.onBackPressedDispatcher.onBackPressed()
        }
        composeRule.waitForIdle()

        // 3. Navigasi tab nav bar -> Pool -> Transaksi -> Lainnya
        composeRule.onNodeWithText("Pool").performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithText("Transaksi").performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithText("Lainnya").performClick()
        composeRule.waitForIdle()

        // 4. Buka accordion Tampilan & toggle Kaca, Tema Gelap, lalu buka sub-layar Log perubahan
        composeRule.onNode(hasScrollAction()).performScrollToNode(hasText("Tampilan"))
        composeRule.onNodeWithText("Tampilan").performClick()
        composeRule.waitForIdle()
        composeRule.onNode(hasScrollAction()).performScrollToNode(hasText("Gelap"))
        composeRule.onNodeWithText("Gelap").performClick()
        composeRule.waitForIdle()
        composeRule.onNode(hasScrollAction()).performScrollToNode(hasText("Mode ringan kaca"))
        composeRule.onNodeWithText("Mode ringan kaca").performClick()
        composeRule.waitForIdle()
        composeRule.onNode(hasScrollAction()).performScrollToNode(hasText("Progressive blur atas"))
        composeRule.onNodeWithText("Progressive blur atas").performClick()
        composeRule.waitForIdle()
        composeRule.onNode(hasScrollAction()).performScrollToNode(hasText("Liquid Glass"))
        composeRule.onNodeWithText("Liquid Glass").performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithText("Liquid Glass").performClick()
        composeRule.waitForIdle()

        composeRule.onNode(hasScrollAction()).performScrollToNode(hasText("Log perubahan"))
        composeRule.onNodeWithText("Log perubahan").performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithContentDescription("Kembali").performClick()
        composeRule.waitForIdle()
    }

    @Test
    fun yangBaruDibukaDariLainnyaDanLihatFiturMembukaAccordion() {
        masukKeModePrototypeJikaDiLayarMasuk()
        tutupYangBaruJikaAda()
        composeRule.onNodeWithText("Lainnya").performClick()
        composeRule.waitForIdle()
        // Riwayat dibuka dari baris "Yang baru" (AC-15-02)
        composeRule.onNode(hasScrollAction()).performScrollToNode(hasText("Pembaruan 8 Des 2026"))
        composeRule.onNodeWithText("Pembaruan 8 Des 2026").performClick()
        composeRule.waitForIdle()
        composeRule.onNodeWithText("Untung/rugi total sejak awal").assertIsDisplayed()
        // "Lihat fitur": lembar tertutup dan accordion Fitur tambahan terbuka (AC-15-01)
        klikDiLembar("Lihat fitur")
        composeRule.onNodeWithText("Mengerti").assertDoesNotExist()
        composeRule.onNode(hasScrollAction()).performScrollToNode(hasText("Rentang Sejak Tarik"))
        composeRule.onNodeWithText("Rentang Sejak Tarik").assertIsDisplayed()
    }

    @Test
    @Config(sdk = [31], qualifiers = "w412dp-h915dp-xxhdpi")
    fun mainActivityLaunchesOnApi31BlurFallback() {
        masukKeModePrototypeJikaDiLayarMasuk()
        tutupYangBaruJikaAda()
        composeRule.onNodeWithText("Pool").performClick()
        composeRule.waitForIdle()
    }
}
