import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, ClipboardList, Search, CalendarDays } from 'lucide-react';

export default function Nav() {
    return (
        <nav className="bottom-nav">
            <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} end>
                <LayoutDashboard size={22} className="nav-icon" />
                Dashboard
            </NavLink>
            <NavLink to="/log" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <ClipboardList size={22} className="nav-icon" />
                Log
            </NavLink>
            <NavLink to="/products" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <Search size={22} className="nav-icon" />
                Products
            </NavLink>
            <NavLink to="/history" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <CalendarDays size={22} className="nav-icon" />
                History
            </NavLink>
        </nav>
    );
}
