import { UserAccountStatus } from '@miniauth/db';
import { AppError } from '@miniauth/shared';
/** Enforced at credential verification time (login / refresh subject). */
export function assertCanAuthenticate(status) {
    if (status === UserAccountStatus.DISABLED) {
        throw new AppError('ACCOUNT_DISABLED', 'Account is disabled');
    }
    if (status === UserAccountStatus.LOCKED) {
        throw new AppError('ACCOUNT_LOCKED', 'Account is temporarily locked');
    }
    if (status === UserAccountStatus.PENDING_VERIFICATION) {
        throw new AppError('EMAIL_NOT_VERIFIED', 'Email address is not verified');
    }
}
//# sourceMappingURL=account-state.js.map