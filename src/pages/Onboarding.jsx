import React, { useState } from 'react';
import { saveProfile } from '../utils/storage';
import { Dna } from 'lucide-react';

export default function Onboarding({ onComplete }) {
    const [step, setStep] = useState(0);
    const [profile, setProfile] = useState({
        sexAtBirth: '',
        ageBand: '',
        pregnant: false,
        breastfeeding: false,
        pcos: false,
        thyroidCondition: false,
        hormonalContraception: false,
    });

    const handleSave = () => {
        saveProfile(profile);
        onComplete();
    };

    const steps = [
        // Step 0: Welcome
        <div className="onboarding-step" key="welcome">
            <div className="onboarding-logo"><Dna size={48} color="#a78bfa" /></div>
            <h1 className="onboarding-title">Hormone Load</h1>
            <p className="onboarding-desc">
                Understand how your daily habits and product choices affect your hormones.
                Evidence-based scoring across 4 axes.
            </p>
            <button className="btn btn-primary btn-block" onClick={() => setStep(1)}>
                Get Started
            </button>
        </div>,

        // Step 1: Basic info
        <div className="onboarding-step" key="basic">
            <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>About You</h2>
            <p className="page-subtitle" style={{ marginBottom: 24 }}>
                This helps us personalize your scoring. All data stays on your device.
            </p>
            <div className="onboarding-form">
                <div className="input-group">
                    <label className="input-label">Sex at birth</label>
                    <div className="chip-group">
                        {['Female', 'Male', 'Intersex'].map(s => (
                            <div
                                key={s}
                                className={`chip ${profile.sexAtBirth === s.toLowerCase() ? 'active' : ''}`}
                                onClick={() => setProfile(p => ({ ...p, sexAtBirth: s.toLowerCase() }))}
                            >
                                {s}
                            </div>
                        ))}
                    </div>
                </div>
                <div className="input-group">
                    <label className="input-label">Age range</label>
                    <div className="chip-group">
                        {['18-25', '26-35', '36-45', '46-55', '55+'].map(a => (
                            <div
                                key={a}
                                className={`chip ${profile.ageBand === a ? 'active' : ''}`}
                                onClick={() => setProfile(p => ({ ...p, ageBand: a }))}
                            >
                                {a}
                            </div>
                        ))}
                    </div>
                </div>
                <button
                    className="btn btn-primary btn-block"
                    onClick={() => setStep(2)}
                    disabled={!profile.sexAtBirth || !profile.ageBand}
                    style={{ marginTop: 16, opacity: (!profile.sexAtBirth || !profile.ageBand) ? 0.4 : 1 }}
                >
                    Continue
                </button>
            </div>
        </div>,

        // Step 2: Health flags
        <div className="onboarding-step" key="flags">
            <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>Health Context</h2>
            <p className="page-subtitle" style={{ marginBottom: 24 }}>
                Optional — these adjust scoring sensitivity. Toggle any that apply.
            </p>
            <div className="onboarding-form">
                <div className="card">
                    {[
                        { key: 'pregnant', label: 'Pregnant' },
                        { key: 'breastfeeding', label: 'Breastfeeding' },
                        { key: 'pcos', label: 'PCOS' },
                        { key: 'thyroidCondition', label: 'Thyroid condition' },
                        { key: 'hormonalContraception', label: 'Hormonal contraception' },
                    ].map(({ key, label }) => (
                        <div className="toggle-row" key={key}>
                            <span className="toggle-label">{label}</span>
                            <label className="toggle-switch">
                                <input
                                    type="checkbox"
                                    checked={profile[key]}
                                    onChange={(e) => setProfile(p => ({ ...p, [key]: e.target.checked }))}
                                />
                                <span className="toggle-slider"></span>
                            </label>
                        </div>
                    ))}
                </div>
                <button
                    className="btn btn-primary btn-block"
                    onClick={handleSave}
                    style={{ marginTop: 24 }}
                >
                    Start Tracking →
                </button>
            </div>
        </div>,
    ];

    return (
        <div className="onboarding">
            <div className="step-indicator">
                {[0, 1, 2].map(i => (
                    <div key={i} className={`step-dot ${step === i ? 'active' : ''}`} />
                ))}
            </div>
            {steps[step]}
        </div>
    );
}
