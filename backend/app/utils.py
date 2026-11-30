from functools import wraps
from flask import jsonify
from flask_jwt_extended import get_jwt


def roles_required(*roles):
    """Restrict a route to users whose JWT 'role' claim is in `roles`."""
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            claims = get_jwt()
            if claims.get("role") not in roles:
                return jsonify({"error": "You don't have permission to do that."}), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator


def paginate_query(query, request, default_per_page=20, max_per_page=100):
    page = request.args.get("page", 1, type=int)
    per_page = min(request.args.get("per_page", default_per_page, type=int), max_per_page)
    result = query.paginate(page=page, per_page=per_page, error_out=False)
    return result
