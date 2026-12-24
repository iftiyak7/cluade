package com.dhal.app.lists

import androidx.annotation.StringRes
import com.dhal.app.R

/** Every blocklist the app knows. Constant names are stored in settings: do not rename them. */
enum class ListId(
    @param:StringRes val title: Int,
    @param:StringRes val summary: Int,
    val source: String,
    val homepage: String,
    val urls: List<String>,
    /** A download with fewer entries is rejected: it is an error page or a captive portal, not the list. */
    val minEntries: Int,
    val enabledByDefault: Boolean,
) {
    ADS(
        R.string.list_ads, R.string.list_ads_summary, "StevenBlack/hosts · MIT",
        "https://github.com/StevenBlack/hosts",
        listOf("$GITHUB/StevenBlack/hosts/master/hosts"), 40_000, true,
    ),
    ADS_PLUS(
        R.string.list_ads_plus, R.string.list_ads_plus_summary, "HaGeZi Pro mini · GPL-3.0",
        HAGEZI_HOME, listOf("$HAGEZI/pro.mini-onlydomains.txt"), 40_000, true,
    ),
    SCAM(
        R.string.list_scam, R.string.list_scam_summary, "HaGeZi Threat Intelligence mini · GPL-3.0",
        HAGEZI_HOME, listOf("$HAGEZI/tif.mini-onlydomains.txt"), 20_000, true,
    ),
    BETTING(
        R.string.list_betting, R.string.list_betting_summary, "HaGeZi Gambling mini · GPL-3.0",
        HAGEZI_HOME, listOf("$HAGEZI/gambling.mini-onlydomains.txt"), 10_000, false,
    ),
    ADULT(
        R.string.list_adult, R.string.list_adult_summary, "HaGeZi NSFW · GPL-3.0",
        HAGEZI_HOME, listOf("$HAGEZI/nsfw-onlydomains.txt"), 20_000, false,
    ),

    /** Rules for the built-in browser; not used for DNS. */
    WEB(
        R.string.list_web, R.string.list_web_summary, "EasyList · CC BY-SA 3.0",
        "https://easylist.to",
        listOf(
            "adservers", "general_block", "thirdparty", "specific_block", "general_hide", "specific_hide",
            "allowlist", "allowlist_general_hide",
        ).map { "$GITHUB/easylist/easylist/master/easylist/easylist_$it.txt" },
        20_000, true,
    ),
    ;

    val isDomainList: Boolean get() = this != WEB
}

private const val GITHUB = "https://raw.githubusercontent.com"
private const val HAGEZI = "$GITHUB/hagezi/dns-blocklists/main/wildcard"
private const val HAGEZI_HOME = "https://github.com/hagezi/dns-blocklists"
