import base64
import hashlib
import json
import os
from pathlib import Path

import jwt
from cryptography.exceptions import UnsupportedAlgorithm
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured

_PRIVATE_CACHE = {}
_PUBLIC_CACHE = {}


def _keys_dir():
    return Path(settings.JWT_KEYS_DIR)


def _private_path():
    return _keys_dir() / "jwt_private.pem"


def _public_path():
    return _keys_dir() / "jwt_public.pem"


def _b64url(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _public_jwk(public_key):
    jwk = jwt.algorithms.RSAAlgorithm.to_jwk(public_key, as_dict=True)
    canonical = json.dumps(jwk, sort_keys=True, separators=(",", ":")).encode()
    kid = _b64url(hashlib.sha256(canonical).digest())[:16]
    jwk.update(
        {
            "kid": kid,
            "use": "sig",
            "alg": settings.JWT_ALGORITHM,
        }
    )
    return jwk


def _write_file(path, data, mode):
    path.parent.mkdir(parents=True, exist_ok=True)
    try:
        os.chmod(path.parent, 0o700)
    except OSError:
        pass
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, mode)
    with os.fdopen(fd, "wb") as handle:
        handle.write(data)


def _generate_keypair(private_path, public_path):
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    private_pem = private_key.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption(),
    )
    public_pem = private_key.public_key().public_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PublicFormat.SubjectPublicKeyInfo,
    )
    try:
        _write_file(private_path, private_pem, 0o600)
        _write_file(public_path, public_pem, 0o644)
    except FileExistsError:
        return _load_private_key(private_path)
    return private_key


def _load_private_key(path):
    try:
        data = path.read_bytes()
    except FileNotFoundError as exc:
        raise ImproperlyConfigured(f"JWT private key not found at {path}") from exc
    try:
        key = serialization.load_pem_private_key(data, password=None)
    except (ValueError, UnsupportedAlgorithm) as exc:
        raise ImproperlyConfigured(f"Could not load JWT private key at {path}") from exc
    return key


def _get_active_private_key():
    env_pem = os.environ.get("JWT_PRIVATE_KEY")
    if env_pem:
        cached = _PRIVATE_CACHE.get("env")
        if cached:
            return cached[1]
        try:
            key = serialization.load_pem_private_key(
                env_pem.replace("\\n", "\n").encode(), password=None
            )
        except (ValueError, UnsupportedAlgorithm) as exc:
            raise ImproperlyConfigured(
                "Could not load JWT private key from JWT_PRIVATE_KEY"
            ) from exc
        _PRIVATE_CACHE["env"] = (None, key)
        return key

    private_path = _private_path()
    public_path = _public_path()
    try:
        mtime = private_path.stat().st_mtime
    except FileNotFoundError:
        mtime = None

    cached = _PRIVATE_CACHE.get(str(private_path))
    if cached and cached[0] == mtime and mtime is not None:
        return cached[1]

    if mtime is None:
        allow_ephemeral = getattr(settings, "JWT_ALLOW_EPHEMERAL_KEYS", settings.DEBUG)
        if not allow_ephemeral:
            raise ImproperlyConfigured(
                f"JWT private key not found at {private_path}. Mount a signing key "
                "or set JWT_ALLOW_EPHEMERAL_KEYS=1 for non-production use."
            )
        private_key = _generate_keypair(private_path, public_path)
        mtime = private_path.stat().st_mtime if private_path.exists() else 0
    else:
        private_key = _load_private_key(private_path)

    if not public_path.exists():
        public_pem = private_key.public_key().public_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PublicFormat.SubjectPublicKeyInfo,
        )
        try:
            _write_file(public_path, public_pem, 0o644)
        except FileExistsError:
            pass

    _PRIVATE_CACHE[str(private_path)] = (mtime, private_key)
    return private_key


def get_active_keypair():
    private_key = _get_active_private_key()
    public_key = private_key.public_key()
    jwk = _public_jwk(public_key)
    return private_key, public_key, jwk["kid"]


def _load_public_key(path):
    try:
        mtime = path.stat().st_mtime
    except FileNotFoundError:
        return None
    cached = _PUBLIC_CACHE.get(str(path))
    if cached and cached[0] == mtime:
        return cached[1]
    try:
        key = serialization.load_pem_public_key(path.read_bytes())
    except (ValueError, UnsupportedAlgorithm):
        return None
    _PUBLIC_CACHE[str(path)] = (mtime, key)
    return key


def get_public_key_map():
    keys = {}
    _, public_key, _ = get_active_keypair()
    active_jwk = _public_jwk(public_key)
    keys[active_jwk["kid"]] = public_key

    for path in sorted(_keys_dir().glob("jwt_public_*.pem")):
        previous = _load_public_key(path)
        if previous is None:
            continue
        previous_jwk = _public_jwk(previous)
        keys[previous_jwk["kid"]] = previous
    return keys


def get_public_key_by_kid(kid):
    if not kid:
        return None
    return get_public_key_map().get(kid)


def get_jwks():
    public_key_map = get_public_key_map()
    return {
        "keys": [_public_jwk(key) for key in public_key_map.values()],
    }
