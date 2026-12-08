package id.pasticuan.wallet.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.pasticuan.wallet.domain.engine.PembaruanEngine
import id.pasticuan.wallet.domain.util.Formatters
import id.pasticuan.wallet.ui.theme.PastiCuanTheme

/**
 * Lembar "Yang baru" (US-15), paritas src/components/YangBaru.tsx: poin per tanggal, ikon dalam lingkaran basuhan
 * hutan, lalu "Lihat fitur" (tonal, bila ada poin ke Fitur tambahan) dan "Mengerti" (primer).
 * Halaman di belakang tidak ikut tergulir karena ModalBottomSheet menutupnya dengan scrim.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun YangBaruSheet(
    kelompok: List<PembaruanEngine.Kelompok>,
    onTutup: () -> Unit,
    onLihatFitur: () -> Unit
) {
    val c = PastiCuanTheme.colors
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val adaFitur = kelompok.any { k -> k.poin.any { it.keFitur } }
    ModalBottomSheet(
        onDismissRequest = onTutup,
        sheetState = sheetState,
        shape = RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp),
        containerColor = glassSheetContainerColor(),
        contentColor = c.ink,
        scrimColor = glassSheetScrimColor()
    ) {
        ApplyLiquidSheetWindowBlur()
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 20.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Text("Yang baru", style = PastiCuanTheme.typography.pageTitle.copy(fontSize = 19.sp), color = c.ink)
            // Hanya riwayat panjang yang perlu digulir; isi pendek tetap diam
            Column(
                modifier = Modifier
                    .weight(1f, fill = false)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                kelompok.forEach { k ->
                    Column {
                        Text(
                            text = Formatters.tanggal(k.tanggal),
                            style = PastiCuanTheme.typography.caption.copy(fontWeight = FontWeight.SemiBold, fontSize = 13.sp),
                            color = c.inkMuted
                        )
                        k.poin.forEachIndexed { i, p ->
                            if (i > 0) HorizontalDivider(color = c.hairline)
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(vertical = 12.dp),
                                verticalAlignment = Alignment.Top,
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                IconDot(
                                    when (p.ikon) {
                                        PembaruanEngine.Ikon.SKALA -> PastiCuanIcons.Scale
                                        PembaruanEngine.Ikon.FITUR -> PastiCuanIcons.AdjustmentsHorizontal
                                        PembaruanEngine.Ikon.LAYAR -> PastiCuanIcons.DeviceMobile
                                    }
                                )
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        p.judul,
                                        style = PastiCuanTheme.typography.body.copy(fontSize = 15.sp, fontWeight = FontWeight.SemiBold),
                                        color = c.ink
                                    )
                                    Spacer(Modifier.height(2.dp))
                                    Text(
                                        p.isi,
                                        style = PastiCuanTheme.typography.caption.copy(fontSize = 13.sp, lineHeight = 19.sp),
                                        color = c.inkMuted
                                    )
                                }
                            }
                        }
                    }
                }
            }
            if (adaFitur) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    PastiCuanButton(text = "Lihat fitur", isPrimary = false, onClick = onLihatFitur, modifier = Modifier.weight(1f))
                    PastiCuanButton(text = "Mengerti", onClick = onTutup, modifier = Modifier.weight(1f))
                }
            } else {
                PastiCuanButton(text = "Mengerti", onClick = onTutup, modifier = Modifier.fillMaxWidth())
            }
            Spacer(Modifier.height(16.dp))
        }
    }
}
