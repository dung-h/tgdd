package com.tgdd.demo.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val LightColors = lightColorScheme(
  primary = Color(0xFF0B5CAD),
  onPrimary = Color(0xFFFFFFFF),
  primaryContainer = Color(0xFFD6E9FF),
  onPrimaryContainer = Color(0xFF002B55),
  secondary = Color(0xFF2C6A4B),
  onSecondary = Color(0xFFFFFFFF),
  tertiary = Color(0xFF816400),
  background = Color(0xFFF3F8FF),
  onBackground = Color(0xFF10233A),
  surface = Color(0xFFFFFFFF),
  onSurface = Color(0xFF10233A),
  surfaceVariant = Color(0xFFE5EDF8),
  onSurfaceVariant = Color(0xFF42566E),
  outline = Color(0xFF7C8EA6),
  error = Color(0xFFBA1A1A),
)

private val DarkColors = darkColorScheme(
  primary = Color(0xFF9DCAFF),
  onPrimary = Color(0xFF00315E),
  primaryContainer = Color(0xFF004882),
  onPrimaryContainer = Color(0xFFD6E9FF),
  secondary = Color(0xFF96D4B3),
  onSecondary = Color(0xFF003823),
  tertiary = Color(0xFFF5C94C),
  background = Color(0xFF0B1626),
  onBackground = Color(0xFFE7F0FF),
  surface = Color(0xFF12243A),
  onSurface = Color(0xFFE7F0FF),
  surfaceVariant = Color(0xFF25384E),
  onSurfaceVariant = Color(0xFFB9CCE3),
  outline = Color(0xFF8CA0B8),
  error = Color(0xFFFFB4AB),
)

@Composable
fun TgddTheme(
  darkTheme: Boolean = isSystemInDarkTheme(),
  content: @Composable () -> Unit,
) {
  MaterialTheme(
    colorScheme = if (darkTheme) DarkColors else LightColors,
    typography = AppTypography,
    content = content,
  )
}