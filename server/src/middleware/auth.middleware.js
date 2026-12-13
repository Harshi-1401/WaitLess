import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import ServiceCentre from '../models/ServiceCentre.js';

export function requireAuth(request, response, next) {
  const authorization = request.get('Authorization') ?? '';
  const [scheme, token] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return response.status(401).json({ success: false, message: 'A valid sign-in token is required.' });
  }

  try {
    if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing.');
    request.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch {
    return response.status(401).json({ success: false, message: 'Your sign-in token is invalid or expired.' });
  }
}

export function allowRoles(...roles) {
  return async (request, response, next) => {
    if (!request.user || !roles.includes(request.user.role)) {
      return response.status(403).json({ success: false, message: 'You do not have permission to access this resource.' });
    }
    if (roles.includes('staff') && request.user.role === 'staff') {
      try {
        const staff = await User.findById(request.user.id).select('role staffStatus assignedCentreIds');
        if (!staff || staff.role !== 'staff' || (staff.staffStatus && staff.staffStatus !== 'approved')) {
          return response.status(403).json({ success: false, message: 'Staff access requires administrator approval.' });
        }
        const activeCentre = await ServiceCentre.exists({ _id: { $in: staff.assignedCentreIds }, isActive: true });
        if (!activeCentre) return response.status(403).json({ success: false, message: 'Staff access requires an assigned active service centre.' });
      } catch (error) {
        return response.status(500).json({ success: false, message: 'Could not verify staff access.' });
      }
    }
    return next();
  };
}
