package com.dhal.app.vpn

import android.content.Context
import android.net.ConnectivityManager
import android.net.LinkProperties
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.Build
import com.dhal.app.data.DnsProvider
import java.net.Inet4Address
import java.net.InetAddress

/** Watches the Wi-Fi or mobile network below the VPN, to know its DNS servers. */
class UnderlyingNetwork(context: Context, private val onPrivateDns: (host: String?) -> Unit) {
    private val connectivity = context.getSystemService(ConnectivityManager::class.java)
    private val ownAddress = InetAddress.getByName(DhalVpnService.DNS_ADDRESS)

    @Volatile private var networkServers: List<InetAddress> = emptyList()

    private val callback = object : ConnectivityManager.NetworkCallback() {
        override fun onLinkPropertiesChanged(network: Network, properties: LinkProperties) {
            networkServers = usableServers(properties.dnsServers, ownAddress)
            if (Build.VERSION.SDK_INT >= 28) onPrivateDns(properties.privateDnsServerName)
        }

        override fun onLost(network: Network) {
            networkServers = emptyList()
        }
    }

    fun start() {
        // The default-network callback is no use here: once the VPN is up it reports the VPN itself, even though this
        // app is excluded from it. A request for a non-VPN network always yields the best real one.
        val request = NetworkRequest.Builder()
            .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
            .addCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN)
            .build()
        connectivity.requestNetwork(request, callback)
    }

    fun stop() = connectivity.unregisterNetworkCallback(callback)

    fun servers(provider: DnsProvider): List<InetAddress> =
        // These are literal addresses, so getByName does not look anything up.
        if (provider == DnsProvider.NETWORK) networkServers else provider.addresses.map(InetAddress::getByName)

    companion object {
        /** IPv4 first; never our own address, because forwarding a query to ourselves would go round in circles. */
        fun usableServers(servers: List<InetAddress>, own: InetAddress): List<InetAddress> =
            servers.filter { it != own }.sortedBy { it !is Inet4Address }
    }
}
