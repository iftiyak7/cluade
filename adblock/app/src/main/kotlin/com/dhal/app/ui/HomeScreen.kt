package com.dhal.app.ui

import android.content.Intent
import android.provider.Settings
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.background
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.semantics.toggleableState
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.dhal.app.R
import com.dhal.app.data.StatsSnapshot
import com.dhal.app.vpn.DhalVpnService
import com.dhal.app.vpn.Protection
import com.dhal.app.vpn.ProtectionState
import java.time.format.TextStyle

@Composable
fun HomeScreen(
    state: ProtectionState,
    problems: Protection.Problems,
    stats: StatsSnapshot?,
    needsConsent: Boolean,
    onToggle: () -> Unit,
    onPause: () -> Unit,
    onResume: () -> Unit,
) {
    val context = LocalContext.current
    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(ScreenPadding).padding(top = 28.dp, bottom = 24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Shield(state, stats?.today?.blocked ?: 0, onToggle)
        Spacer(Modifier.height(20.dp))
        val (title, detail) = when (state) {
            is ProtectionState.On -> R.string.shield_on to stringResource(R.string.home_on_hint)
            is ProtectionState.Paused -> R.string.state_paused to stringResource(R.string.state_paused_until, formatTime(context, state.until))
            ProtectionState.Starting -> R.string.state_starting to ""
            ProtectionState.Off -> R.string.shield_off to
                stringResource(if (needsConsent) R.string.home_off_hint else R.string.home_off_hint_short)
            is ProtectionState.Failed ->
                if (state.takenOver) R.string.state_taken_over to stringResource(R.string.state_taken_over_detail)
                else R.string.state_failed to stringResource(R.string.state_failed_detail)
        }
        Text(stringResource(title), style = MaterialTheme.typography.headlineMedium, textAlign = TextAlign.Center)
        Text(
            detail, Modifier.widthIn(max = 340.dp).padding(top = 4.dp), textAlign = TextAlign.Center,
            style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        if (state is ProtectionState.On) {
            OutlinedButton(onPause, Modifier.padding(top = 16.dp)) { Text(stringResource(R.string.action_pause, count(DhalVpnService.PAUSE_MINUTES))) }
        } else if (state is ProtectionState.Paused) {
            OutlinedButton(onResume, Modifier.padding(top = 16.dp)) { Text(stringResource(R.string.action_resume)) }
        }
        Spacer(Modifier.height(24.dp))

        if (state.isRunning) {
            problems.privateDnsHost?.let { host ->
                Problem(stringResource(R.string.problem_private_dns_title), stringResource(R.string.problem_private_dns_body, host)) {
                    context.startActivity(Intent(Settings.ACTION_WIRELESS_SETTINGS))
                }
            }
            if (problems.lockdown) {
                Problem(stringResource(R.string.problem_lockdown_title), stringResource(R.string.problem_lockdown_body)) {
                    context.startActivity(Intent(Settings.ACTION_VPN_SETTINGS))
                }
            }
        }
        if (stats != null) {
            WeekPanel(stats)
            if (stats.topBlocked.isNotEmpty()) TopPanel(stats.topBlocked)
        }
    }
}

/**
 * The switch. A dhal is the round shield of the subcontinent, held together by four bosses around its centre; here
 * the bosses close in and light up when the shield is raised.
 */
@Composable
private fun Shield(state: ProtectionState, blockedToday: Int, onToggle: () -> Unit) {
    val on = state is ProtectionState.On || state == ProtectionState.Starting
    val raised by animateFloatAsState(if (on) 1f else 0f, tween(450), label = "shield")
    val colors = MaterialTheme.colorScheme
    val face = lerp(colors.surfaceContainer, colors.primary, raised)
    val edge = lerp(colors.outline, colors.primary, raised)
    val metal = lerp(colors.outline, colors.onPrimary, raised)
    val ink = lerp(colors.onSurface, colors.onPrimary, raised)
    val stateText = stringResource(
        when (state) {
            is ProtectionState.On -> R.string.shield_on
            is ProtectionState.Paused -> R.string.state_paused
            ProtectionState.Starting -> R.string.state_starting
            else -> R.string.shield_off
        },
    )
    val action = stringResource(if (on) R.string.action_turn_off else R.string.shield_turn_on)
    val name = stringResource(R.string.app_name)
    Box(
        Modifier.size(248.dp).clip(CircleShape)
            .clickable(remember { MutableInteractionSource() }, ripple(), role = Role.Switch, onClick = onToggle)
            .clearAndSetSemantics {
                contentDescription = name
                stateDescription = stateText
                role = Role.Switch
                toggleableState = ToggleableState(on)
                onClick(action) { onToggle(); true }
            },
        contentAlignment = Alignment.Center,
    ) {
        Canvas(Modifier.fillMaxSize()) {
            val r = size.minDimension / 2
            drawCircle(face, r)
            drawCircle(edge, r - 1.dp.toPx(), style = Stroke(2.dp.toPx()))
            drawCircle(metal.copy(alpha = 0.45f), r * 0.90f, style = Stroke(1.dp.toPx()))
            val reach = r * (0.60f - 0.04f * raised)
            for (x in intArrayOf(-1, 1)) for (y in intArrayOf(-1, 1)) {
                val at = center + Offset(x * reach, y * reach)
                drawCircle(metal, r * 0.062f, at)
                drawCircle(metal.copy(alpha = 0.45f), r * 0.105f, at, style = Stroke(1.dp.toPx()))
            }
        }
        if (on) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(count(blockedToday), style = MaterialTheme.typography.displayLarge, color = ink, maxLines = 1)
                Text(stringResource(R.string.shield_blocked_today), style = MaterialTheme.typography.titleSmall, color = ink)
            }
        } else {
            Text(
                stringResource(if (state is ProtectionState.Paused) R.string.action_resume else R.string.shield_turn_on),
                style = MaterialTheme.typography.headlineSmall, color = ink, textAlign = TextAlign.Center, modifier = Modifier.widthIn(max = 150.dp),
            )
        }
    }
}

@Composable
private fun Problem(title: String, body: String, onOpen: () -> Unit) {
    Card(
        Modifier.fillMaxWidth().padding(bottom = 12.dp), shape = MaterialTheme.shapes.large,
        colors = CardDefaults.cardColors(MaterialTheme.colorScheme.errorContainer, MaterialTheme.colorScheme.onErrorContainer),
    ) {
        Column(Modifier.padding(start = 16.dp, top = 16.dp, end = 16.dp, bottom = 4.dp)) {
            Text(title, style = MaterialTheme.typography.titleMedium)
            Text(body, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(top = 4.dp))
            TextButton(onOpen, Modifier.align(Alignment.End)) { Text(stringResource(R.string.problem_open_settings)) }
        }
    }
}

/** Seven columns, one per day. Tapping a column shows its exact numbers. */
@Composable
private fun WeekPanel(stats: StatsSnapshot) {
    var selected by rememberSaveable { mutableIntStateOf(6) }
    val locale = LocalConfiguration.current.locales[0]
    val max = stats.week.maxOf { it.second.blocked }
    Panel(Modifier.padding(bottom = 12.dp)) {
        Column(Modifier.padding(16.dp)) {
            Text(stringResource(R.string.week_title), style = MaterialTheme.typography.titleMedium)
            if (max == 0) {
                Text(
                    stringResource(R.string.week_empty), Modifier.padding(top = 4.dp),
                    style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                return@Column
            }
            val (day, counts) = stats.week[selected]
            fun describe(name: String, total: String, blocked: String, format: String) = format.format(name, blocked, total)
            val format = stringResource(R.string.week_day_value)
            Text(
                describe(day.dayOfWeek.getDisplayName(TextStyle.FULL_STANDALONE, locale), count(counts.total), count(counts.blocked), format),
                Modifier.padding(top = 2.dp), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Row(Modifier.fillMaxWidth().padding(top = 16.dp)) {
                stats.week.forEachIndexed { i, (date, c) ->
                    val label = describe(date.dayOfWeek.getDisplayName(TextStyle.FULL_STANDALONE, locale), count(c.total), count(c.blocked), format)
                    Column(
                        Modifier.weight(1f).clip(MaterialTheme.shapes.small).clickable { selected = i }
                            .semantics(mergeDescendants = true) { contentDescription = label; this.selected = i == selected },
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Box(Modifier.height(96.dp), contentAlignment = Alignment.BottomCenter) {
                            // A day with even one blocked request stays visible next to a busy one.
                            val height = if (c.blocked == 0) 1.dp else maxOf(4.dp, 96.dp * (c.blocked.toFloat() / max))
                            val color = when {
                                c.blocked == 0 -> MaterialTheme.colorScheme.outlineVariant
                                i == selected -> MaterialTheme.colorScheme.primary
                                else -> MaterialTheme.colorScheme.primary.copy(alpha = 0.45f)
                            }
                            Spacer(Modifier.size(24.dp, height).background(color, RoundedCornerShape(topStart = 4.dp, topEnd = 4.dp)))
                        }
                        Text(
                            date.dayOfWeek.getDisplayName(TextStyle.SHORT_STANDALONE, locale), Modifier.padding(vertical = 6.dp).clearAndSetSemantics {},
                            style = MaterialTheme.typography.labelMedium, maxLines = 1,
                            color = if (i == selected) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun TopPanel(top: List<Pair<String, Int>>) = Panel {
    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text(stringResource(R.string.top_title), style = MaterialTheme.typography.titleMedium)
        top.forEach { (domain, times) ->
            Row(Modifier.fillMaxWidth().semantics(mergeDescendants = true) {}, horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                Text(domain, Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium, maxLines = 1, overflow = TextOverflow.MiddleEllipsis)
                Text(count(times), style = MaterialTheme.typography.titleSmall)
            }
        }
    }
}
