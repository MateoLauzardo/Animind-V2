import hmac
from flask import Flask, Response, jsonify, request
from app.errors import ClipServiceError, InvalidFileError, UnauthorizedError
from app.service import MAX_CLIP_BYTES




#NOTE - service is a 'clipservice' object from service.py
def create_app(service, admin_key):
    
    # instance 
    app = Flask(__name__)
    
    
    # True only if the request carries the right X-Admin-Key header.
    # compare_digest takes the same time however wrong the key is, so it can't be guessed by timing.
    def is_admin():
        given = request.headers.get("X-Admin-Key", "")
        return bool(admin_key) and hmac.compare_digest(given.encode(), admin_key.encode())

    def require_admin():
        if not is_admin():
            raise UnauthorizedError()
    

    # Not a route/a decorator. "error" is an OBJECT. Whatever error that is raised from errors.py 
    @app.errorhandler(ClipServiceError)
    def handle_error(error):
        # return "error": str(self) , status code 
        return jsonify(error.to_dict()), error.status_code
    
    
    
    @app.route("/shows", methods=["POST"])
    def create_show_route():
        
        # reads the json body from a request
        # {"slug": "naruto", "title": "Naruto"} -> could just do two strings but we are requesting json so needs to be in that format PLUS its fragile 
        # we use json cuz its POST and post sends data in json format 
        data = request.get_json(silent=True) or {}
        
        # call service.create.show 
        # needs a slug and title from data 
        new_show_created = service.create_show(data.get("slug"), data.get("title"))
        
        return jsonify(new_show_created), 201
    
    
    
    @app.route("/shows", methods=["GET"])
    def list_shows_route():

        # .args reading from url 
        limit = request.args.get("limit", default=10, type=int)
        offset = request.args.get("offset", default=0, type=int)

        return jsonify(service.list_shows(limit, offset))
        
    

    @app.route('/shows/<slug>/clips', methods=["GET"])
    def list_clips_route(slug:str):
        
        limit = request.args.get("limit", default=10, type=int)
        offset = request.args.get("offset", default=0, type=int)

        return jsonify(service.list_clips(slug, limit, offset))
    
    
    
    @app.route("/clips/<int:clip_id>/download", methods=["GET"])
    def download_clip_route(clip_id:int):

        clip, data = service.download_clip(clip_id, include_pending=is_admin())


        headers = {"Content-Disposition": f'attachment; filename="clip-{clip["id"]}.mp4"'}
        return Response(data, mimetype="video/mp4", headers=headers)



    @app.route("/clips/<int:clip_id>", methods=["DELETE"])
    def delete_clip_route(clip_id:int):
        
        require_admin()

        return jsonify(service.delete_clip(clip_id))
    
    
    @app.route("/shows/<slug>/clips", methods=["POST"])
    def upload_clip_route(slug:str):
        
        
        # comes from request 
        title_given = request.form.get("title")
        file_given = request.files.get("file")
        
        
        if file_given is None:
            raise InvalidFileError("no file included")
        
        file_name_given = file_given.filename
        file_bytes_given = file_given.read()
        

        new_clip_created = service.upload_clip(slug, title_given, file_name_given, file_bytes_given)
        
        
        return jsonify(new_clip_created), 201
    
   
   
    @app.route("/clips/<int:clip_id>/approve", methods=["POST"])
    def approve_clip_route(clip_id:int):

        require_admin()

        return jsonify(service.approve_clip(clip_id))


    @app.route("/admin/clips/pending", methods=["GET"])
    def list_pending_clips_route():

        require_admin()

        limit = request.args.get("limit", default=10, type=int)
        offset = request.args.get("offset", default=0, type=int)

        return jsonify(service.list_pending_clips(limit, offset))
   
   
   
    
    @app.route("/health", methods=['GET'])
    def health_route():
                
        return jsonify({"status": "ok"}), 200
    
    
       
    
    app.config["MAX_CONTENT_LENGTH"] = MAX_CLIP_BYTES
    @app.errorhandler(413)
    def handle_too_large(error):
        
        return jsonify({"error": "file too large"}), 413
       
    
       
    
    return app 