package com.tgdd.demo.ui

import java.text.NumberFormat
import java.util.Locale

private val vnd = NumberFormat.getCurrencyInstance(Locale.US).apply {
  currency = java.util.Currency.getInstance("VND")
  maximumFractionDigits = 0
}

fun formatVnd(amount: Int): String = vnd.format(amount)

