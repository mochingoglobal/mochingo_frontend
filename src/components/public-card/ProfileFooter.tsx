/** The only Mochingo branding on a public profile: a subtle line at the bottom. */
export default function ProfileFooter({ className = '', color }: { className?: string; color?: string }) {
    return (
        <p className={`text-center text-[11px] tracking-wide opacity-70 ${className}`} style={color ? { color } : undefined}>
            Powered by <strong className="font-extrabold">Mochingo</strong>
        </p>
    );
}
