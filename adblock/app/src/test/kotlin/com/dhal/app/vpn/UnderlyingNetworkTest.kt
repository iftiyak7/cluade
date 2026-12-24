package com.dhal.app.vpn

import org.junit.Assert.assertEquals
import org.junit.Test
import java.net.InetAddress

class UnderlyingNetworkTest {
    @Test fun `prefers IPv4 servers and never asks itself`() {
        fun ip(s: String) = InetAddress.getByName(s)
        val own = ip(DhalVpnService.DNS_ADDRESS)
        assertEquals(listOf(ip("192.168.0.1"), ip("2001:db8::1")), UnderlyingNetwork.usableServers(listOf(ip("2001:db8::1"), own, ip("192.168.0.1")), own))
    }
}
