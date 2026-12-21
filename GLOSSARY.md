# Thread Spool

Domain language shared by the library and its host integrations.

## Integration

**Host**:
The app that renders a discussion and owns sign-in and routing.

**Adapter**:
The object that a host supplies to read and write comments in its backend.

**Session**:
Who the host says is signed in. It grants no permissions.

**Viewer**:
The backend's answer to who is looking and what they can do in this discussion.

## Discussions and comments

**Discussion**:
The comments and conversations associated with one host resource, such as an article.

**Discussion owner**:
The author of the host resource a discussion belongs to. This role does not imply moderation authority.

**Root**:
A top-level comment.

**Preview**:
The first few replies, delivered together with their root.

**Slice**:
One batch of a comment's replies, with a way to ask for the next.

**Tombstone**:
What is left of a deleted comment that still has replies.

## People and accounts

**Account**:
A backend's record of one signed-in person, named on their comments by a stable public id.

**Provider**:
A service a person holds an account with, such as GitHub. Also called an identity provider. The backend that serves the comments is not one.

**Profile**:
A public account an author holds with a provider, shown on their comments however they signed in.

**Tag**:
Short text under an author's name that tells accounts apart where no profile shows. It is not proof of identity.
